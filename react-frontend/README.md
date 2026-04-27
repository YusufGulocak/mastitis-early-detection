# 🐄 Mastitis Tahmin Sistemi

XGBoost + FastAPI + .NET 8 Web API + React tabanlı mastitis risk tahmin uygulaması.

---

## Proje Yapısı

```
mastitis/
├── ml-service/          # Python FastAPI + XGBoost
├── dotnet-api/          # .NET 8 Web API (Gateway)
└── react-frontend/      # React + Tailwind UI
```

---

## Çalıştırma

### 1️⃣ Python ML Servisi

```bash
cd ml-service
pip install -r requirements.txt

# Modeli eğit (ilk çalıştırmada zorunlu)
python model/train.py

# API'yi başlat
python main.py
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

### 2️⃣ .NET Web API

```bash
cd dotnet-api

# appsettings.json içindeki ML servisi URL'ini kontrol et:
# "MLService": { "BaseUrl": "http://localhost:8000" }

dotnet run
# → http://localhost:5000
# → http://localhost:5000/swagger
```

### 3️⃣ React Frontend

```bash
cd react-frontend
npm install

# .env dosyası oluştur
echo "VITE_API_URL=http://localhost:5000/api" > .env

npm run dev
# → http://localhost:5173
```

---

## API Endpointleri

### Python FastAPI (port 8000)
| Method | Endpoint          | Açıklama              |
|--------|-------------------|-----------------------|
| POST   | /predict          | Tek tahmin            |
| POST   | /predict/batch    | Toplu tahmin          |
| GET    | /model/info       | Model bilgisi         |
| POST   | /model/retrain    | Yeniden eğit          |
| GET    | /health           | Sağlık kontrolü       |

### .NET API (port 5000)
| Method | Endpoint                          | Açıklama         |
|--------|-----------------------------------|------------------|
| GET    | /api/animals                      | Tüm hayvanlar    |
| POST   | /api/animals                      | Yeni hayvan      |
| POST   | /api/animals/{id}/measurements    | Ölçüm ekle       |
| POST   | /api/prediction/{id}              | Tahmin yap       |
| GET    | /api/prediction/{id}/history      | Geçmiş           |
| GET    | /api/prediction/dashboard         | Dashboard özeti  |

---

## Özellikler

- **XGBoost** ile somatik hücre sayısı, iletkenlik ve süt verimi tabanlı mastitis sınıflandırması
- **3 risk seviyesi**: Düşük / Orta / Yüksek
- **Dashboard**: Haftalık trend grafiği, günlük risk özeti
- **Hayvan yönetimi**: CRUD + ölçüm takibi
- **Tahmin geçmişi**: Hayvan bazlı geçmiş grafik
