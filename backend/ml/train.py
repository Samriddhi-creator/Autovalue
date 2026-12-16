"""Train the AutoValue price model.  Run from backend/:  python -m ml.train"""
import json
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import KFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBRegressor

from .features import CAT, NUM, add_features

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artifacts"
SEED = 42


def load() -> pd.DataFrame:
    df = pd.read_csv(ROOT / "data" / "cardekho.csv").drop_duplicates()
    df = df.rename(columns={
        "Brand": "brand", "Model": "variant", "Year": "year", "Selling_Price": "price",
        "KM_Driven": "km", "Fuel": "fuel", "Seller_Type": "seller",
        "Transmission": "transmission", "Owner": "owner"})
    df["car"] = df.variant.str.split().str[:3].str.join(" ")
    df = df[df.km.between(100, 500_000) & df.price.between(30_000, 10_000_000)]
    return df.drop(columns="variant").reset_index(drop=True)


def pipeline(model) -> Pipeline:
    # Preprocessing lives inside the pipeline, so it is re-fitted on each CV fold (no leakage).
    pre = ColumnTransformer([
        ("num", StandardScaler(), NUM),
        ("cat", OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=5,
                              sparse_output=False), CAT),
    ])
    return Pipeline([("pre", pre), ("model", model)])


def score(y, p) -> dict:
    return {"mae": float(mean_absolute_error(y, p)),
            "rmse": float(root_mean_squared_error(y, p)),
            "r2": float(r2_score(y, p)),
            "mdape": float(np.median(np.abs(p - y) / y) * 100)}


def main():
    df = load()
    ref_year = int(df.year.max())
    train, test = train_test_split(df, test_size=0.2, random_state=SEED)
    X, y = add_features(train, ref_year), np.log(train.price)
    Xt, yt = add_features(test, ref_year), test.price.to_numpy()
    cv = KFold(5, shuffle=True, random_state=SEED)

    candidates = {
        "Ridge regression": Ridge(alpha=1.0),
        "Random forest": RandomForestRegressor(n_estimators=300, min_samples_leaf=2,
                                               random_state=SEED, n_jobs=-1),
        "Gradient boosting": GradientBoostingRegressor(random_state=SEED),
        "XGBoost": XGBRegressor(n_estimators=500, learning_rate=0.04, max_depth=5,
                                subsample=0.8, colsample_bytree=0.8, random_state=SEED),
    }
    results, oof = {}, {}
    for name, m in candidates.items():
        oof[name] = cross_val_predict(pipeline(m), X, y, cv=cv)
        results[name] = score(train.price.to_numpy(), np.exp(oof[name]))
        print(f"{name:18}", {k: round(v, 3) for k, v in results[name].items()})

    # XGBoost is served because it gives exact TreeSHAP values for explanations.
    served = "XGBoost"
    pipe = pipeline(candidates[served]).fit(X, y)
    # Split-conformal style 80% interval from out-of-fold residuals.
    q = float(np.quantile(np.abs(y - oof[served]), 0.8))
    pred = np.exp(pipe.predict(Xt))

    med = train.groupby(["car", "year"]).price.median()
    car_med = train.groupby("car").price.median()
    base = np.array([med.get((r.car, r.year), car_med.get(r.car, train.price.median()))
                     for r in test.itertuples()])
    coverage = float(np.mean((yt >= pred * np.exp(-q)) & (yt <= pred * np.exp(q))))

    pre = pipe["pre"]
    imp = pipe["model"].feature_importances_
    enc = pre.named_transformers_["cat"]
    owners = list(NUM)
    for i, c in enumerate(CAT):
        n = len(enc.categories_[i])
        inf = enc.infrequent_categories_[i]
        if inf is not None:
            n -= len(inf) - 1
        owners += [c] * n
    assert len(owners) == len(imp)
    importance = pd.Series(imp).groupby(owners).sum().sort_values(ascending=False)

    OUT.mkdir(exist_ok=True)
    joblib.dump({"pipeline": pipe, "q": q, "ref_year": ref_year, "owners": owners},
                OUT / "model.joblib")
    info = {
        "trained_on": str(date.today()), "rows": len(df), "served_model": served,
        "cv": results, "test": score(yt, pred), "baseline_test": score(yt, base),
        "interval": {"target": 0.8, "test_coverage": coverage},
        "importance": {k: float(v) for k, v in importance.items()},
    }
    (OUT / "model_info.json").write_text(json.dumps(info, indent=2))
    cars = df.groupby("brand").car.unique().apply(sorted).to_dict()
    options = {"cars": cars, "years": [int(df.year.min()), ref_year],
               **{c: sorted(df[c].unique()) for c in ["fuel", "seller", "transmission", "owner"]}}
    (OUT / "options.json").write_text(json.dumps(options, indent=2))
    b = df.groupby("brand").price.agg(["median", "count"]).query("count >= 15")
    analytics = {
        "brands": [{"label": k, "median": float(r["median"]), "count": int(r["count"])}
                   for k, r in b.sort_values("median", ascending=False).iterrows()],
        "years": [{"label": str(k), "median": float(r["median"]), "count": int(r["count"])}
                  for k, r in df.groupby("year").price.agg(["median", "count"])
                  .query("count >= 15").iterrows()],
    }
    (OUT / "analytics.json").write_text(json.dumps(analytics, indent=2))
    print(json.dumps({k: info[k] for k in ["test", "baseline_test", "interval"]}, indent=2))


if __name__ == "__main__":
    main()
