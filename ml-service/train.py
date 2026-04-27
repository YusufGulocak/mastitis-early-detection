# -*- coding: utf-8 -*-
"""
Model egitimi: python train.py
Gercek CSV verisiyle XGBoost modeli egitir.
"""
import sys
import os
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, roc_auc_score
from xgboost import XGBClassifier
from pipeline import build_preprocessing_pipeline, engineer_features, FEATURE_COLUMNS, CSV_COLUMN_MAP

# Windows'ta UTF-8 cikti icin
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

MODEL_PATH = os.path.join(os.path.dirname(__file__), "mastitis_model.pkl")
PREPROCESSOR_PATH = os.path.join(os.path.dirname(__file__), "preprocessor.pkl")

# CSV dosyasinin konumu
DATA_PATH = os.path.join(os.path.dirname(__file__), "cow_milk_mastitis_dataset.csv")


def load_data() -> pd.DataFrame:
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(
            f"Veri seti bulunamadi: {DATA_PATH}\n"
            "cow_milk_mastitis_dataset.csv dosyasini ml-service klasorune kopyalayin."
        )
    df = pd.read_csv(DATA_PATH)
    df = df.rename(columns=CSV_COLUMN_MAP)
    print(f"[OK] {len(df)} satir yuklendi. Mastitis orani: {df['mastitis'].mean():.1%}")
    return df


def train():
    print("[*] Veri hazirlaniyor...")
    df = load_data()

    X = engineer_features(df)
    y = df["mastitis"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("[*] Preprocessing pipeline olusturuluyor...")
    preprocessor = build_preprocessing_pipeline()
    X_train_processed = preprocessor.fit_transform(X_train)
    X_test_processed  = preprocessor.transform(X_test)

    print("[*] XGBoost modeli egitiliyor...")
    model = XGBClassifier(
        n_estimators=200,
        max_depth=5,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        scale_pos_weight=(y_train == 0).sum() / (y_train == 1).sum(),
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(
        X_train_processed, y_train,
        eval_set=[(X_test_processed, y_test)],
        verbose=False,
    )

    preds = model.predict(X_test_processed)
    proba = model.predict_proba(X_test_processed)[:, 1]

    print("\n[=] Model Performansi:")
    print(classification_report(y_test, preds, target_names=["Saglikli", "Mastitis"]))
    print(f"ROC-AUC: {roc_auc_score(y_test, proba):.4f}")

    print(f"\n[*] Model kaydediliyor -> {MODEL_PATH}")
    joblib.dump(model, MODEL_PATH)
    joblib.dump(preprocessor, PREPROCESSOR_PATH)
    print("[OK] Egitim tamamlandi!")


if __name__ == "__main__":
    train()
