import json
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import xgboost as xgb

from ml.features import add_features

ART = Path(__file__).resolve().parents[1] / "artifacts"
LABELS = {"age": "Car age", "km": "Kilometres driven", "brand": "Brand", "car": "Model",
          "fuel": "Fuel type", "seller": "Seller type", "transmission": "Transmission",
          "owner": "Ownership history"}


@lru_cache
def bundle():
    return joblib.load(ART / "model.joblib")


@lru_cache
def load_json(name: str):
    return json.loads((ART / name).read_text())


def predict(car: dict, asking_price: float | None) -> dict:
    b = bundle()
    pipe = b["pipeline"]
    x = pipe["pre"].transform(add_features(pd.DataFrame([car]), b["ref_year"]))
    log_price = float(pipe["model"].predict(x)[0])
    price = float(np.exp(log_price))
    low, high = price * np.exp(-b["q"]), price * np.exp(b["q"])

    shap = pipe["model"].get_booster().predict(xgb.DMatrix(x), pred_contribs=True)[0][:-1]
    grouped = pd.Series(shap).groupby(b["owners"]).sum()
    top = grouped.reindex(grouped.abs().sort_values(ascending=False).index)[:3]
    reasons = [{"feature": LABELS[k], "effect_pct": round(float(np.expm1(v) * 100), 1)}
               for k, v in top.items()]

    verdict = None
    if asking_price is not None:
        verdict = ("below_range" if asking_price < low else
                   "above_range" if asking_price > high else "within_range")
    return {"price": round(price, -3), "low": round(low, -3), "high": round(high, -3),
            "asking_price": asking_price, "verdict": verdict, "reasons": reasons}
