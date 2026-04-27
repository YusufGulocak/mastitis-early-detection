# Mastitis Erken Tespit Sistemi

Süt ineklerinde meme iltihabı (mastitis) riskini makine öğrenmesiyle tahmin eden 3 katmanlı web uygulaması.

## Mimari

```
React UI (port 5173)
    ↕ HTTP
.NET Web API (port 5229)
    ↕ HTTP
Python FastAPI ML Servisi (port 8000)
    ↕ File I/O
XGBoost Model (.pkl)
```

## Teknolojiler

| Katman | Teknoloji |
|--------|-----------|
| Frontend | React 18 + TypeScript, Vite 5, Tailwind CSS 3, Recharts |
| Backend | .NET 10 Web API, Entity Framework Core 10, SQLite |
| ML Servisi | Python, FastAPI, XGBoost 2.0.3, scikit-learn |

## Bileşenler

### `ml-service/` — Python ML Servisi
- `main.py`: 5 endpoint (health, model info, predict, batch predict, retrain)
- `predict.py`: Tahmin mantığı, risk sınıflandırma (Low/Medium/High), öneriler
- `train.py`: Model eğitimi ve hiperparametre optimizasyonu
- `pipeline.py`: Özellik mühendisliği (log dönüşümü, özellik seçimi)
- `prediction.py`: Pydantic şemaları (istek/yanıt doğrulama)
- `cow_milk_mastitis_dataset.csv`: Eğitim verisi (~800 kayıt)

### `dotnet-api/` — C# .NET 10 Web API
- `Entities.cs`: Animal, MilkMeasurement, PredictionLog domain modelleri
- `AppDbContext.cs`: EF DbContext, ilişkiler ve indeksler
- `DTOs.cs`: Record tabanlı DTO'lar
- `MLService.cs`: Python ML servisiyle HTTP iletişimi
- `PredictionService.cs`: Tahmin & kaydetme iş mantığı
- `AnimalsController.cs`: Hayvan CRUD (soft delete)
- `PredictionController.cs`: Tahmin, geçmiş, dashboard endpointleri

### `react-frontend/` — React 18 + TypeScript
- `src/pages/`: Dashboard, Animals, Prediction sayfaları
- `src/components/`: Layout, StatCard, RiskBadge bileşenleri
- `src/services/api.js`: .NET API ile iletişim katmanı
- `src/hooks/usePrediction.js`: Tahmin state yönetimi

## Tahmin Girdileri

| Alan | Açıklama |
|------|----------|
| somatic_cell_count | Somatik hücre sayısı (bin/mL) |
| electrical_conductivity | Elektrik iletkenliği (mS/cm) |
| milk_temperature | Süt sıcaklığı (°C) |
| ph_level | pH değeri |
| milk_yield | Süt verimi (L) |
| clotting_observed | Pıhtılaşma gözlemi (bool) |
| days_in_milk | Laktasyondaki gün sayısı |

## Kurulum ve Çalıştırma

```bash
# Python ML servisi
cd ml-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# .NET API
cd dotnet-api/MastitisAPI
dotnet run

# React Frontend
cd react-frontend
npm install
npm run dev
```

## Veritabanı

SQLite — 3 tablo:
- **Animals**: TagNo (unique), Breed, BirthYear, LactationNumber, IsActive (soft delete)
- **MilkMeasurements**: AnimalId (FK), 7 ölçüm alanı
- **PredictionLogs**: AnimalId (FK), MastitisProbability, RiskLevel, Recommendation, ModelVersion

> Hayvan silme hard delete değil **soft delete** (IsActive=false)  
> Model yeniden eğitmek için `POST /model/retrain` endpointini kullan
