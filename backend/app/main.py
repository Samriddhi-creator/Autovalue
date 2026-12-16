from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import auth, predictor
from .config import CORS_ORIGINS
from .db import Prediction, User, get_db

app = FastAPI(title="AutoValue API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS,
                   allow_methods=["*"], allow_headers=["*"])


class CarIn(BaseModel):
    brand: str
    car: str
    year: int
    km: int = Field(ge=100, le=500_000)
    fuel: str
    seller: str
    transmission: str
    owner: str
    asking_price: float | None = Field(None, gt=0, le=100_000_000, allow_inf_nan=False)

    @field_validator("fuel", "seller", "transmission", "owner")
    @classmethod
    def known(cls, v, info):
        if v not in predictor.load_json("options.json")[info.field_name]:
            raise ValueError(f"Unknown {info.field_name}: {v}")
        return v

    @model_validator(mode="after")
    def supported(self):
        o = predictor.load_json("options.json")
        if self.car not in o["cars"].get(self.brand, []):
            raise ValueError("This brand/model is not in the training data")
        lo, hi = o["years"]
        if not lo <= self.year <= hi:
            raise ValueError(f"Year must be between {lo} and {hi}")
        return self


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


@app.get("/health")
def health():
    predictor.bundle()
    return {"ok": True}


@app.get("/options")
def options():
    return predictor.load_json("options.json")


@app.get("/analytics")
def analytics():
    return predictor.load_json("analytics.json")


@app.get("/model-info")
def model_info():
    return predictor.load_json("model_info.json")


@app.post("/predict")
def predict(body: CarIn, save: bool = True, db: Session = Depends(get_db),
            user: User | None = Depends(auth.optional_user)):
    car = body.model_dump(exclude={"asking_price"})
    result = predictor.predict(car, body.asking_price)
    if user and save:
        db.add(Prediction(user_id=user.id, car=car, result=result))
        db.commit()
    return result


@app.post("/auth/register", status_code=201)
def register(body: Credentials, db: Session = Depends(get_db)):
    user = User(email=body.email.lower(), password_hash=auth.hasher.hash(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "That email is already registered")
    return {"token": auth.make_token(user)}


@app.post("/auth/login")
def login(body: Credentials, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not auth.hasher.verify(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": auth.make_token(user)}


@app.get("/me/predictions")
def history(db: Session = Depends(get_db), user: User = Depends(auth.current_user)):
    rows = db.scalars(select(Prediction).where(Prediction.user_id == user.id)
                      .order_by(Prediction.id.desc()).limit(100))
    return [{"id": r.id, "car": r.car, "result": r.result, "created_at": r.created_at}
            for r in rows]


@app.delete("/me/predictions/{pid}", status_code=204)
def delete_prediction(pid: int, db: Session = Depends(get_db),
                      user: User = Depends(auth.current_user)):
    row = db.get(Prediction, pid)
    if row is None or row.user_id != user.id:
        raise HTTPException(404, "Not found")
    db.delete(row)
    db.commit()
