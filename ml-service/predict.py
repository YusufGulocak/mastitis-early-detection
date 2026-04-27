import joblib
import numpy as np
import pandas as pd
import os
from pipeline import engineer_features

MODEL_PATH       = os.path.join(os.path.dirname(__file__), "mastitis_model.pkl")
PREPROCESSOR_PATH = os.path.join(os.path.dirname(__file__), "preprocessor.pkl")

_model       = None
_preprocessor = None


def _load_artifacts():
    global _model, _preprocessor
    if _model is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                "Model bulunamadı. Önce 'python model/train.py' çalıştırın."
            )
        _model        = joblib.load(MODEL_PATH)
        _preprocessor = joblib.load(PREPROCESSOR_PATH)


def get_risk_label(probability: float) -> str:
    if probability >= 0.75:
        return "HIGH"
    elif probability >= 0.45:
        return "MEDIUM"
    return "LOW"


def get_recommendation(risk: str) -> str:
    return {
        "HIGH":   "⚠️ Acil veteriner muayenesi gereklidir.",
        "MEDIUM": "📋 48 saat içinde kontrol edilmesi önerilir.",
        "LOW":    "✅ Rutin takip yeterlidir.",
    }[risk]


def predict_single(input_data: dict) -> dict:
    _load_artifacts()
    df = pd.DataFrame([input_data])
    df_features = engineer_features(df)
    X = _preprocessor.transform(df_features)
    proba = float(_model.predict_proba(X)[0][1])
    risk  = get_risk_label(proba)
    return {
        "mastitis_probability": round(proba, 4),
        "risk_level":           risk,
        "recommendation":       get_recommendation(risk),
        "model_version":        "1.0.0",
    }


def predict_batch(records: list[dict]) -> list[dict]:
    _load_artifacts()
    df = pd.DataFrame(records)
    df_features = engineer_features(df)
    X = _preprocessor.transform(df_features)
    probas = _model.predict_proba(X)[:, 1]
    results = []
    for i, (record, proba) in enumerate(zip(records, probas)):
        p    = float(proba)
        risk = get_risk_label(p)
        results.append({
            "cow_id":               record.get("cow_id", f"cow_{i}"),
            "mastitis_probability": round(p, 4),
            "risk_level":           risk,
            "recommendation":       get_recommendation(risk),
            "model_version":        "1.0.0",
        })
    return results
