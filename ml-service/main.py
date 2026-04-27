from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from prediction import (
    PredictionRequest, PredictionResponse,
    BatchPredictionRequest, BatchPredictionResponse,
    ModelInfoResponse,
)
from predict import predict_single, predict_batch
from pipeline import FEATURE_COLUMNS
import uvicorn

app = FastAPI(
    title="Mastitis Tahmin API",
    description="XGBoost tabanlı süt sığırlarında mastitis risk tahmini servisi",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Production'da .NET API adresiyle sınırla
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Endpoints ────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "mastitis-ml"}


@app.get("/model/info", response_model=ModelInfoResponse)
def model_info():
    return ModelInfoResponse(
        model_name="MastitisXGBoost",
        version="1.0.0",
        features=FEATURE_COLUMNS,
        description="Somatik hücre sayısı, iletkenlik ve süt verimi tabanlı mastitis sınıflandırıcı",
    )


@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    try:
        result = predict_single(request.model_dump())
        return PredictionResponse(cow_id=request.cow_id, **result)
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Tahmin hatası: {str(e)}")


@app.post("/predict/batch", response_model=BatchPredictionResponse)
def predict_batch_endpoint(request: BatchPredictionRequest):
    try:
        records = [r.model_dump() for r in request.records]
        results = predict_batch(records)

        responses = [PredictionResponse(**r) for r in results]
        return BatchPredictionResponse(
            results=responses,
            total_count=len(responses),
            high_risk_count=sum(1 for r in responses if r.risk_level == "HIGH"),
            medium_risk_count=sum(1 for r in responses if r.risk_level == "MEDIUM"),
            low_risk_count=sum(1 for r in responses if r.risk_level == "LOW"),
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Toplu tahmin hatası: {str(e)}")


@app.post("/model/retrain")
def retrain():
    """Modeli yeniden eğit (arka planda çalışır)."""
    try:
        import subprocess, sys
        subprocess.Popen([sys.executable, "model/train.py"])
        return {"message": "Eğitim başlatıldı. /model/info ile versiyonu takip edin."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
