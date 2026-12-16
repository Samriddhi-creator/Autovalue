import pandas as pd

NUM = ["age", "km"]
CAT = ["brand", "car", "fuel", "seller", "transmission", "owner"]


def add_features(df: pd.DataFrame, ref_year: int) -> pd.DataFrame:
    out = df.copy()
    out["age"] = ref_year - out["year"]
    return out[NUM + CAT]
