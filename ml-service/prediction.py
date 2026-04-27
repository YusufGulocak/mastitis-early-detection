from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class RiskLevel(str, Enum):
    LOW    = "LOW"
    MEDIUM = "MEDIUM"
    HIGH   = "HIGH"


class PredictionRequest(BaseModel):
    cow_id:             Optional[str]  = Field(None, description="Hayvan ID / küpe no")
    somatic_cell_count: float          = Field(...,  ge=0,    description="Somatik hücre sayısı (hücre/mL)")
    milk_conductivity:  float          = Field(...,  ge=0,    description="Süt elektrik iletkenliği (mS/cm)")
    milk_temperature:   float          = Field(...,  ge=30,   le=45,  description="Meme sütü sıcaklığı (°C)")
    milk_ph:            float          = Field(...,  ge=5.5,  le=8.5, description="Süt pH değeri")
    milk_yield:         float          = Field(...,  ge=0,    description="Günlük süt verimi (litre)")
    clotting:           int            = Field(...,  ge=0,    le=1,   description="Pıhtılaşma testi (0=Yok, 1=Var)")
    days_in_milk:       int            = Field(...,  ge=1,    le=400, description="Laktasyondaki gün sayısı")


class PredictionResponse(BaseModel):
    cow_id:               Optional[str]
    mastitis_probability: float
    risk_level:           RiskLevel
    recommendation:       str
    model_version:        str


class BatchPredictionRequest(BaseModel):
    records: List[PredictionRequest]


class BatchPredictionResponse(BaseModel):
    results:       List[PredictionResponse]
    total_count:   int
    high_risk_count:   int
    medium_risk_count: int
    low_risk_count:    int


class ModelInfoResponse(BaseModel):
    model_name:    str
    version:       str
    features:      List[str]
    description:   str
