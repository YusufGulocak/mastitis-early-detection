import pandas as pd
import numpy as np
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer


FEATURE_COLUMNS = [
    "somatic_cell_count",
    "milk_conductivity",
    "milk_temperature",
    "milk_ph",
    "milk_yield",
    "clotting",
    "days_in_milk",
]

# CSV sütun adları → pipeline sütun adları
CSV_COLUMN_MAP = {
    "Milk_Temperature":   "milk_temperature",
    "Milk_pH":            "milk_ph",
    "Milk_Conductivity":  "milk_conductivity",
    "Somatic_Cell_Count": "somatic_cell_count",
    "Milk_Yield":         "milk_yield",
    "Clotting":           "clotting",
    "Day":                "days_in_milk",
    "class1":             "mastitis",
}


def build_preprocessing_pipeline() -> Pipeline:
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    # SCC log transform (dağılımı normalize etmek için)
    df["somatic_cell_count"] = np.log1p(df["somatic_cell_count"])

    # Eksik sütunları sıfırla doldur (opsiyonel alanlar için)
    for col in FEATURE_COLUMNS:
        if col not in df.columns:
            df[col] = 0.0

    return df[FEATURE_COLUMNS]
