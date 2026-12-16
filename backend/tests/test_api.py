import os
import tempfile

os.environ["DATABASE_URL"] = "sqlite:///" + tempfile.mkdtemp() + "/test.db"

import pytest
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.main import app

client = TestClient(app)
CAR = {"brand": "Maruti", "car": "Maruti Swift VDI", "year": 2016, "km": 60000,
       "fuel": "Diesel", "seller": "Individual", "transmission": "Manual", "owner": "First Owner"}


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)


def token(email):
    r = client.post("/auth/register", json={"email": email, "password": "password123"})
    assert r.status_code == 201
    return {"Authorization": "Bearer " + r.json()["token"]}


def test_predict_returns_range_and_reasons():
    r = client.post("/predict", json=CAR).json()
    assert 0 < r["low"] < r["price"] < r["high"]
    assert len(r["reasons"]) == 3


@pytest.mark.parametrize("price,verdict", [(1, "below_range"), (90_000_000, "above_range")])
def test_verdict(price, verdict):
    r = client.post("/predict", json={**CAR, "asking_price": price})
    assert r.json()["verdict"] == verdict


@pytest.mark.parametrize("patch", [{"km": -5}, {"year": 1800}, {"fuel": "Water"}, {"car": "Batmobile"}])
def test_rejects_bad_input(patch):
    assert client.post("/predict", json={**CAR, **patch}).status_code == 422


def test_history_is_private():
    a, b = token("a@example.com"), token("b@example.com")
    client.post("/predict", json=CAR, headers=a)
    rows = client.get("/me/predictions", headers=a).json()
    assert len(rows) == 1
    assert client.get("/me/predictions", headers=b).json() == []
    url = f"/me/predictions/{rows[0]['id']}"
    assert client.delete(url, headers=b).status_code == 404
    assert client.delete(url, headers=a).status_code == 204


def test_auth():
    token("a@example.com")
    dup = client.post("/auth/register", json={"email": "a@example.com", "password": "password123"})
    assert dup.status_code == 409
    bad = client.post("/auth/login", json={"email": "a@example.com", "password": "wrong-password"})
    assert bad.status_code == 401
    assert client.get("/me/predictions").status_code == 401
