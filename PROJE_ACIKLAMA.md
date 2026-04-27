# Mastitis Tahmin Sistemi — Tam Proje Açıklaması

---

## 1. PROJE NE YAPIYOR?

Bu sistem, süt ineklerinde **mastitis** (meme iltihabı) hastalığını erken tespit etmek için
yapay zeka kullanan bir web uygulamasıdır.

Çiftçi sütün ölçüm değerlerini girer → sistem makine öğrenmesi ile analiz eder →
"Yüksek / Orta / Düşük Risk" olarak sonuç verir.

---

## 2. SİSTEMİN 3 KATMANI

```
[REACT - Kullanıcı Arayüzü]   ← Çiftçinin baktığı ekran (tarayıcıda çalışır)
           ↕ HTTP
[.NET API - Arka Uç]           ← Veri tabanı yönetimi, iş mantığı (sunucuda çalışır)
           ↕ HTTP
[PYTHON - Yapay Zeka Servisi]  ← XGBoost modeli, tahmin yapar (ayrı sunucuda çalışır)
```

Her katman birbirinden bağımsızdır. Birbirleriyle internet üzerinden konuşurlar.

---

## 3. VERİ AKIŞI (Bir tahmin nasıl yapılır?)

```
1. Kullanıcı formu doldurur (SCC, pH, sıcaklık vb.)
2. React bu veriyi .NET API'ye gönderir (POST /api/prediction/{id})
3. .NET API Python servisine iletir (POST http://localhost:8000/predict)
4. Python modeli tahmin yapar → olasılık değeri döner (örn: 0.87)
5. .NET bu sonucu veritabanına kaydeder
6. .NET sonucu React'e gönderir
7. React ekranda "YÜKSEK RİSK - Acil veteriner!" gösterir
```

---

## 4. PYTHON KATMANI (ml-service/)

Python katmanı yapay zeka motorudur. FastAPI ile bir web servisi olarak çalışır.

### 4.1 main.py — Servisin Kapısı

```python
app = FastAPI(title="Mastitis Tahmin API")
```

FastAPI bir web sunucusu kütüphanesidir. Bu dosya 4 adres (endpoint) tanımlar:

| Adres | Ne yapar |
|-------|----------|
| GET /health | "Servis çalışıyor mu?" sorusunu yanıtlar |
| GET /model/info | Modelin hangi özellikleri kullandığını listeler |
| POST /predict | Tek bir inek için tahmin yapar |
| POST /predict/batch | Birden fazla inek için aynı anda tahmin yapar |
| POST /model/retrain | Modeli yeniden eğitmek için train.py'yi başlatır |

```python
@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    result = predict_single(request.model_dump())
    return PredictionResponse(cow_id=request.cow_id, **result)
```
Bu fonksiyon: gelen veriyi al → predict_single'a gönder → sonucu döndür.

---

### 4.2 prediction.py — Veri Şemaları (Sözleşmeler)

Bu dosya "gelen veri nasıl görünmeli?" sorusunu yanıtlar.
Pydantic kütüphanesi ile veri doğrulaması yapılır.

```python
class PredictionRequest(BaseModel):
    somatic_cell_count: float   # Somatik hücre sayısı
    milk_conductivity:  float   # Elektrik iletkenliği
    milk_temperature:   float   # Sıcaklık
    milk_ph:            float   # pH değeri
    milk_yield:         float   # Günlük süt miktarı
    clotting:           int     # Pıhtılaşma testi (0=yok, 1=var)
    days_in_milk:       int     # Laktasyondaki kaçıncı gün
```

Eğer bu alanlardan biri eksik ya da yanlış tipte gelirse Python otomatik hata verir.
Böylece modele bozuk veri girmez.

---

### 4.3 pipeline.py — Veriyi Hazırlama

Ham veri modele direkt verilemez. Önce "temizlenmesi" gerekir.

```python
FEATURE_COLUMNS = [
    "somatic_cell_count",  # Model bu 7 özelliği kullanır
    "milk_conductivity",
    "milk_temperature",
    "milk_ph",
    "milk_yield",
    "clotting",
    "days_in_milk",
]
```

```python
def engineer_features(df):
    df["somatic_cell_count"] = np.log1p(df["somatic_cell_count"])
    # log1p: 148 → 5.0, 800 → 6.7
    # SCC değerleri çok geniş aralıkta (50-1000+) olduğu için
    # logaritma alarak dağılımı düzleştiriyoruz. Model böyle daha iyi öğrenir.
    return df[FEATURE_COLUMNS]
```

```python
def build_preprocessing_pipeline():
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        # Eksik değerleri ortanca ile doldur
        ("scaler", StandardScaler()),
        # Tüm değerleri aynı ölçeğe getir (0 civarı, standart sapma=1)
        # Örnek: SCC=148, sıcaklık=36.5 — bunları karşılaştırılabilir hale getirir
    ])
```

---

### 4.4 train.py — Modeli Eğitmek

Bu dosya **sadece bir kez çalıştırılır** (model eğitiminde). Sonuçlar .pkl dosyasına kaydedilir.

```python
DATA_PATH = "cow_milk_mastitis_dataset.csv"  # Gerçek veri seti

def load_data():
    df = pd.read_csv(DATA_PATH)
    df = df.rename(columns={
        "Milk_Temperature": "milk_temperature",  # CSV sütun adları → kod adları
        "Milk_pH": "milk_ph",
        ...
    })
    return df
```

```python
def train():
    df = load_data()                           # 800 satır veri yükle
    X = engineer_features(df)                  # 7 özelliği hazırla
    y = df["mastitis"]                         # Hedef: 0=sağlıklı, 1=mastitis

    X_train, X_test = train_test_split(X, y, test_size=0.2)
    # %80 eğitim, %20 test

    model = XGBClassifier(
        n_estimators=200,       # 200 karar ağacı kullan
        max_depth=5,            # Her ağaç en fazla 5 seviye derine insin
        learning_rate=0.05,     # Küçük adımlarla öğren (daha doğru ama yavaş)
        scale_pos_weight=...    # Mastitis az görüldüğü için o sınıfa ağırlık ver
    )
    model.fit(X_train, y_train)   # Modeli eğit

    joblib.dump(model, "mastitis_model.pkl")          # Modeli kaydet
    joblib.dump(preprocessor, "preprocessor.pkl")    # Ön işleyiciyi kaydet
```

**XGBoost nedir?** "Gradient Boosted Trees" algoritması. Birçok küçük karar ağacını
arka arkaya eğiterek hatalardan öğrenir. Tablolar üzerinde çok başarılıdır.

---

### 4.5 predict.py — Tahmin Yapmak

Model eğitildikten sonra her yeni veri bu dosyadan geçer.

```python
_model = None         # Başlangıçta model bellekte yok
_preprocessor = None

def _load_artifacts():
    global _model, _preprocessor
    if _model is None:             # Sadece ilk seferde dosyadan yükle
        _model = joblib.load("mastitis_model.pkl")
        _preprocessor = joblib.load("preprocessor.pkl")
```

```python
def get_risk_label(probability):
    if probability >= 0.75:   return "HIGH"    # %75+ → Yüksek risk
    elif probability >= 0.45: return "MEDIUM"  # %45-75 → Orta risk
    else:                     return "LOW"     # %45 altı → Düşük risk

def get_recommendation(risk):
    return {
        "HIGH":   "Acil veteriner muayenesi gereklidir.",
        "MEDIUM": "48 saat içinde kontrol edilmesi önerilir.",
        "LOW":    "Rutin takip yeterlidir.",
    }[risk]
```

```python
def predict_single(input_data):
    _load_artifacts()
    df = pd.DataFrame([input_data])          # Dict'i tabloya çevir
    df_features = engineer_features(df)      # Özellikleri hazırla
    X = _preprocessor.transform(df_features) # Ölçekle
    proba = float(_model.predict_proba(X)[0][1])  # Mastitis olasılığı
    # predict_proba → [sağlıklı_olasılığı, mastitis_olasılığı]
    # [0][1] → ilk satırın mastitis olasılığını al
    risk = get_risk_label(proba)
    return {"mastitis_probability": proba, "risk_level": risk, ...}
```

---

## 5. .NET KATMANI (dotnet-api/MastitisAPI/)

.NET katmanı "beyni" olarak çalışır. Veritabanını yönetir, React ile Python arasında köprü kurar.

### 5.1 Program.cs — Uygulamanın Başlangıç Noktası

```csharp
var builder = WebApplication.CreateBuilder(args);
```
Bu satır uygulamayı kurmaya başlar.

```csharp
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));
```
"SQLite veritabanı kullanacağız, bağlantıyı appsettings.json'dan al" der.
SQLite tek bir dosyadır (mastitis.db). Kurulum gerektirmez.

```csharp
builder.Services.AddHttpClient<IMLService, MLService>(client =>
    client.BaseAddress = new Uri("http://localhost:8000"));
```
"Python servisine HTTP istekleri yapacak bir istemci oluştur" der.

```csharp
builder.Services.AddScoped<IPredictionService, PredictionService>();
```
"PredictionService sınıfını dependency injection ile kullanılabilir yap" der.
Dependency Injection: Bir sınıf başka bir sınıfa ihtiyaç duyduğunda .NET onu
otomatik olarak oluşturup verir. El ile `new PredictionService()` yazmak zorunda kalmayız.

```csharp
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();   // Uygulama açılırken veritabanını otomatik güncelle
}
```

---

### 5.2 Entities.cs — Veritabanı Tabloları

Her class bir veritabanı tablosuna karşılık gelir.

```csharp
public class Animal
{
    public int Id { get; set; }          // Otomatik artan numara (1, 2, 3...)
    public string TagNo { get; set; }    // Küpe numarası: "TR123456"
    public string Breed { get; set; }    // Irk: "Holstein"
    public int BirthYear { get; set; }   // Doğum yılı: 2021
    public int LactationNumber { get; set; }  // Kaçıncı laktasyonu: 2
    public bool IsActive { get; set; } = true;  // Soft delete için

    // İlişkiler (bir hayvanın birçok ölçümü ve tahmini olabilir):
    public ICollection<MilkMeasurement> Measurements { get; set; }
    public ICollection<PredictionLog> Predictions { get; set; }
}
```

```csharp
public class MilkMeasurement
{
    public int AnimalId { get; set; }        // Hangi hayvana ait?
    public DateTime MeasuredAt { get; set; } // Ne zaman ölçüldü?
    public float SomaticCellCount { get; set; }  // SCC değeri
    public float MilkConductivity { get; set; }  // İletkenlik
    public float MilkTemperature { get; set; }   // Sıcaklık
    public float MilkPh { get; set; }            // pH
    public float MilkYield { get; set; }         // Süt miktarı
    public int Clotting { get; set; }            // Pıhtılaşma (0/1)
    public int DaysInMilk { get; set; }          // Laktasyondaki gün
}
```

```csharp
public class PredictionLog
{
    public int AnimalId { get; set; }
    public float MastitisProbability { get; set; }  // Örn: 0.87 (%87)
    public RiskLevel RiskLevel { get; set; }        // Low / Medium / High
    public string Recommendation { get; set; }      // "Acil veteriner..."
    public string ModelVersion { get; set; }        // "1.0.0"
}
```

---

### 5.3 AppDbContext.cs — Veritabanı Bağlantısı

Entity Framework Core adlı kütüphane, C# nesneleri ile SQL veritabanı arasında
çeviri yapar. Biz SQL yazmak zorunda kalmayız, C# ile çalışırız.

```csharp
public class AppDbContext : DbContext
{
    public DbSet<Animal> Animals { get; set; }           // Animals tablosu
    public DbSet<MilkMeasurement> Measurements { get; set; }
    public DbSet<PredictionLog> Predictions { get; set; }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Animal>(e => {
            e.HasIndex(a => a.TagNo).IsUnique();   // İki hayvan aynı küpe no'ya sahip olamaz
        });

        mb.Entity<MilkMeasurement>(e => {
            e.HasOne(m => m.Animal)                // Bir ölçüm bir hayvana ait
             .WithMany(a => a.Measurements)        // Bir hayvanın birçok ölçümü var
             .OnDelete(DeleteBehavior.Cascade);    // Hayvan silinince ölçümleri de sil
        });
    }
}
```

---

### 5.4 DTOs.cs — Veri Transfer Nesneleri

DTO (Data Transfer Object): API'ye gelen/giden veriyi temsil eden sade sınıflardır.
Entity sınıflarını direkt dışarıya açmak yerine DTO kullanırız (güvenlik + esneklik).

```csharp
// Frontend'den gelen tahmin isteği:
public record PredictionRequestDto(
    string?  CowId,            // Küpe no (opsiyonel)
    float    SomaticCellCount, // SCC
    float    MilkConductivity, // İletkenlik
    float    MilkTemperature,  // Sıcaklık
    float    MilkPh,           // pH
    float    MilkYield,        // Süt verimi
    int      Clotting,         // Pıhtılaşma
    int      DaysInMilk        // Laktasyondaki gün
);

// Frontend'e gönderilen tahmin sonucu:
public record PredictionResponseDto(
    string?  CowId,
    float    MastitisProbability,  // 0.0 ile 1.0 arası
    string   RiskLevel,            // "LOW", "MEDIUM", "HIGH"
    string   Recommendation,       // "Acil veteriner..."
    string   ModelVersion,
    DateTime PredictedAt
);
```

`record` keyword'ü: C#'ta değişmez (immutable) veri nesnesi oluşturur.
Normal class'tan farkı: otomatik eşitlik kontrolü ve kısa sözdizimi.

---

### 5.5 MLService.cs — Python'a Bağlanmak

```csharp
public class MLService(HttpClient httpClient, ILogger<MLService> logger) : IMLService
{
    public async Task<PredictionResponseDto?> PredictAsync(PredictionRequestDto request)
    {
        // 1. İsteği JSON'a çevir
        var json = JsonSerializer.Serialize(request, JsonOpts);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        // 2. Python servisine gönder (http://localhost:8000/predict)
        var response = await httpClient.PostAsync("/predict", content);
        response.EnsureSuccessStatusCode();  // Hata varsa exception fırlat

        // 3. Gelen JSON'u C# nesnesine çevir
        var body = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<PredictionResponseDto>(body, JsonOpts);
    }
}
```

`async / await`: Ağ isteği yapılırken uygulama beklemez, başka işlere devam eder.
İstek tamamlanınca kaldığı yerden devam eder. Bu performansı artırır.

`IMLService` interface'i neden var? Test yazmak ve bağımlılığı azaltmak için.
Interface bir sözleşmedir: "Bu metotları uygula, nasıl uyguladığın önemli değil."

---

### 5.6 PredictionService.cs — İş Mantığı

```csharp
public class PredictionService(AppDbContext db, IMLService mlService, ...) : IPredictionService
{
    public async Task<PredictionResponseDto?> PredictAndSaveAsync(int animalId, PredictionRequestDto dto)
    {
        // 1. Python'dan tahmin al
        var result = await mlService.PredictAsync(dto);
        if (result is null) return null;  // Python çalışmıyorsa null dön

        // 2. Risk seviyesini enum'a çevir
        var riskEnum = result.RiskLevel switch
        {
            "HIGH"   => RiskLevel.High,
            "MEDIUM" => RiskLevel.Medium,
            _        => RiskLevel.Low,   // _ default case demek
        };

        // 3. Sonucu veritabanına kaydet
        var log = new PredictionLog {
            AnimalId = animalId,
            MastitisProbability = result.MastitisProbability,
            RiskLevel = riskEnum,
            ...
        };
        db.Predictions.Add(log);
        await db.SaveChangesAsync();

        return result with { PredictedAt = log.PredictedAt };
        // "with" ifadesi: aynı record'u kopyala ama PredictedAt'i değiştir
    }

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync()
    {
        var today = DateTime.UtcNow.Date;

        // Bugünkü tahminleri al
        var todayPreds = await db.Predictions
            .Where(p => p.PredictedAt >= today)
            .ToListAsync();

        // Son 7 günün trendi (her gün için High/Medium/Low sayısı)
        var weeklyTrend = Enumerable.Range(0, 7).Select(i => {
            var date = today.AddDays(-i);
            var dayPreds = db.Predictions.Where(p => p.PredictedAt.Date == date).ToList();
            return new RiskTrendDto(
                date.ToString("MM/dd"),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.High),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.Medium),
                dayPreds.Count(p => p.RiskLevel == RiskLevel.Low)
            );
        }).Reverse().ToList();

        return new DashboardSummaryDto(...);
    }
}
```

---

### 5.7 AnimalsController.cs — Hayvan İşlemleri

Controller: HTTP isteklerini karşılayan sınıftır. Her metot bir URL'ye karşılık gelir.

```csharp
[ApiController]
[Route("api/[controller]")]  // → api/animals
public class AnimalsController(AppDbContext db) : ControllerBase
{
    [HttpGet]                         // GET api/animals
    public async Task<ActionResult<List<AnimalDto>>> GetAll()
    {
        var animals = await db.Animals
            .Where(a => a.IsActive)           // Silinmemişleri getir
            .Select(a => new AnimalDto(...))  // Entity → DTO'ya çevir
            .ToListAsync();
        return Ok(animals);   // HTTP 200 + JSON listesi
    }

    [HttpPost]                        // POST api/animals
    public async Task<ActionResult<AnimalDto>> Create([FromBody] CreateAnimalDto dto)
    {
        var animal = new Animal { TagNo = dto.TagNo, ... };
        db.Animals.Add(animal);
        await db.SaveChangesAsync();
        return CreatedAtAction(...);  // HTTP 201 Created
    }

    [HttpDelete("{id}")]              // DELETE api/animals/5
    public async Task<IActionResult> Delete(int id)
    {
        var animal = await db.Animals.FindAsync(id);
        animal.IsActive = false;      // Soft delete: gerçekten silmiyoruz
        await db.SaveChangesAsync();  // Sadece IsActive=false yapıyoruz
        return NoContent();           // HTTP 204
    }
}
```

**Soft delete neden?** Hayvanı tamamen silersek geçmiş tahmin kayıtları anlamsız kalır.
IsActive=false yaparak "sanki silmiş gibi" gösteririz ama veriler duruyor.

---

### 5.8 PredictionController.cs — Tahmin İşlemleri

```csharp
[Route("api/[controller]")]  // → api/prediction
public class PredictionController(IPredictionService predictionService) : ControllerBase
{
    [HttpPost("{animalId}")]           // POST api/prediction/3
    public async Task<ActionResult<PredictionResponseDto>> Predict(
        int animalId, [FromBody] PredictionRequestDto dto)
    {
        var result = await predictionService.PredictAndSaveAsync(animalId, dto);
        if (result is null)
            return StatusCode(503, "ML servisi çalışmıyor.");  // 503 Service Unavailable
        return Ok(result);
    }

    [HttpGet("{animalId}/history")]   // GET api/prediction/3/history?days=30
    public async Task<ActionResult<List<PredictionResponseDto>>> GetHistory(
        int animalId, [FromQuery] int days = 30)
    {
        var history = await predictionService.GetHistoryAsync(animalId, days);
        return Ok(history);
    }

    [HttpGet("dashboard")]            // GET api/prediction/dashboard
    public async Task<ActionResult<DashboardSummaryDto>> GetDashboard()
    {
        var summary = await predictionService.GetDashboardSummaryAsync();
        return Ok(summary);
    }
}
```

---

## 6. REACT KATMANI (react-frontend/src/)

React, kullanıcının tarayıcıda gördüğü arayüzü oluşturur.
Bileşen (component) tabanlıdır: Her UI parçası ayrı bir dosyadır.

### 6.1 main.jsx — Başlangıç Noktası

```jsx
import './index.css'   // Tailwind CSS'i yükle

ReactDOM.createRoot(document.getElementById('root')).render(
    <App />            // Tüm uygulamayı 'root' div'ine yerleştir
)
```

`index.html`'de `<div id="root"></div>` var. React buraya yapışır ve her şeyi buraya çizer.

---

### 6.2 App.jsx — Sayfa Yönlendirmesi (Router)

```jsx
<BrowserRouter>          {/* URL'yi takip eder */}
  <Layout>               {/* Kenar menü her sayfada görünür */}
    <Routes>
      <Route path="/"           element={<Dashboard />} />   {/* / → Dashboard */}
      <Route path="/animals"    element={<Animals />} />     {/* /animals → Hayvanlar */}
      <Route path="/predict/:id" element={<Prediction />} /> {/* /predict/3 → Tahmin */}
    </Routes>
  </Layout>
</BrowserRouter>
```

`:id` dinamik parametredir. `/predict/3` → `id = 3`

---

### 6.3 services/api.js — Sunucuya Bağlanmak

```javascript
const BASE_URL = "http://localhost:5229/api";

async function request(path, options = {}) {
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();   // JSON yanıtı JavaScript nesnesine çevir
}

// Her fonksiyon bir API isteğine karşılık gelir:
export const getAnimals = () => request("/animals");
export const createAnimal = (data) => request("/animals", {
    method: "POST",
    body: JSON.stringify(data)   // JavaScript nesnesini JSON'a çevir
});
export const predict = (animalId, data) =>
    request(`/prediction/${animalId}`, { method: "POST", body: JSON.stringify(data) });
```

---

### 6.4 hooks/usePrediction.js — Durum Yönetimi

Hook: React'te mantık kodunu ayrı dosyaya taşıma yöntemi.

```javascript
export function usePrediction() {
    const [result,  setResult]  = useState(null);   // Tahmin sonucu
    const [loading, setLoading] = useState(false);  // "Yükleniyor" göstergesi
    const [error,   setError]   = useState(null);   // Hata mesajı

    const runPrediction = useCallback(async (animalId, formData) => {
        setLoading(true);    // Butonu devre dışı bırak, spinner göster
        setError(null);
        try {
            const res = await predict(animalId, formData);  // API isteği
            setResult(res);  // Sonucu kaydet → ekran otomatik güncellenir
            return res;
        } catch (e) {
            setError(e.message);  // Hata mesajını göster
        } finally {
            setLoading(false);   // Her durumda loading'i kapat
        }
    }, []);

    return { result, loading, error, runPrediction };
}
```

`useState`: React'te değişken gibidir. Değiştiğinde ekran otomatik yenilenir.
`useCallback`: Fonksiyonu gereksiz yere yeniden oluşturmayı önler (performans).

---

### 6.5 components/Layout.jsx — Kenar Menü

```jsx
const NAV = [
    { to: "/",          label: "Dashboard", icon: "📊" },
    { to: "/animals",   label: "Hayvanlar", icon: "🐄" },
    { to: "/predict/0", label: "Tahmin Yap", icon: "🔬" },
];

export default function Layout({ children }) {
    const { pathname } = useLocation();  // Hangi sayfadayız?
    return (
        <div className="min-h-screen bg-gray-50 flex">
            <aside className="w-60 bg-white border-r ...">
                {NAV.map(({ to, label, icon }) => {
                    const active = pathname === to;  // Aktif menü öğesi mavi renk
                    return <Link to={to} className={active ? "bg-blue-50 text-blue-700" : ...}>{label}</Link>
                })}
            </aside>
            <main>{children}</main>  {/* Sayfa içeriği buraya gelir */}
        </div>
    );
}
```

`children`: Layout'un içine yerleştirilen içerik. Dashboard, Animals veya Prediction sayfaları.

---

### 6.6 pages/Dashboard.jsx — Ana Sayfa

```jsx
useEffect(() => {
    getDashboard().then(setSummary);  // Sayfa yüklenince dashboard verisini al
    getAnimals().then(setAnimals);    // Hayvan listesini al
}, []);
// [] boş dizi: sadece sayfa ilk açıldığında çalışır
```

```jsx
<StatCard icon="🔴" title="Yüksek Risk" value={summary?.highRiskToday ?? 0} />
// summary?.highRiskToday : summary null ise hata vermeden undefined döner
// ?? 0 : undefined ise 0 kullan
```

---

### 6.7 pages/Animals.jsx — Hayvan Yönetimi

```jsx
const handleSubmit = async (e) => {
    e.preventDefault();   // Sayfanın yenilenmesini engelle (form default davranışı)
    setSaving(true);
    try {
        await createAnimal({
            tagNo: form.tagNo,
            birthYear: parseInt(form.birthYear),  // String → Number dönüşümü
            ...
        });
        setShowForm(false);
        load();   // Listeyi yenile
    } finally {
        setSaving(false);
    }
};
```

---

### 6.8 pages/Prediction.jsx — Tahmin Sayfası

```jsx
const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
        cowId: animal?.tagNo,
        somaticCellCount: parseFloat(form.somaticCellCount),
        milkPh: parseFloat(form.milkPh),
        clotting: parseInt(form.clotting),
        ...
    };
    await runPrediction(animalId, payload);  // usePrediction hook'undan
};
```

Tahmin sonucu gelince `ResultCard` bileşeni gösterilir:

```jsx
{result ? <ResultCard result={result} /> : <p>Formu doldurun...</p>}
```

`result` null ise bilgilendirme mesajı, null değilse sonuç kartı gösterilir.

---

### 6.9 Tailwind CSS Nedir?

Tailwind, hazır CSS sınıflarının kütüphanesidir. CSS dosyası yazmak yerine
doğrudan HTML/JSX'e sınıf adı yazılır.

```jsx
<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
```

| Sınıf | Anlamı |
|-------|--------|
| `bg-white` | Arka plan beyaz |
| `rounded-2xl` | Köşeler yuvarlak |
| `shadow-sm` | Hafif gölge |
| `p-6` | İçeride 24px boşluk (padding) |
| `text-sm` | Küçük yazı |
| `flex` | Flexbox düzeni |
| `grid grid-cols-2` | 2 sütunlu grid |

---

## 7. DOSYA YAPISI ÖZETİ

```
mastitis/
├── ml-service/                    ← Python / Yapay Zeka
│   ├── main.py                    ← FastAPI sunucusu, endpoint'ler
│   ├── prediction.py              ← Veri şemaları (ne gelmeli, ne gitmeli)
│   ├── pipeline.py                ← Veri hazırlama, özellik mühendisliği
│   ├── train.py                   ← Modeli eğitir (bir kez çalışır)
│   ├── predict.py                 ← Tahmin mantığı
│   ├── mastitis_model.pkl         ← Eğitilmiş XGBoost modeli (binary)
│   ├── preprocessor.pkl           ← Ölçekleyici (binary)
│   └── cow_milk_mastitis_dataset.csv ← Eğitim verisi
│
├── dotnet-api/MastitisAPI/        ← C# / .NET Backend
│   ├── Program.cs                 ← Başlangıç, servis kayıtları
│   ├── Entities.cs                ← Veritabanı tabloları (Animal, MilkMeasurement...)
│   ├── AppDbContext.cs            ← EF Core bağlantısı
│   ├── DTOs.cs                    ← Giriş/çıkış veri şemaları
│   ├── MLService.cs               ← Python'a HTTP isteği atar
│   ├── PredictionService.cs       ← İş mantığı, DB'ye yazar
│   ├── AnimalsController.cs       ← /api/animals endpoint'leri
│   ├── PredictionController.cs    ← /api/prediction endpoint'leri
│   ├── appsettings.json           ← Yapılandırma (DB yolu, ML URL)
│   ├── mastitis.db                ← SQLite veritabanı dosyası
│   └── Migrations/                ← DB şema değişiklikleri
│
└── react-frontend/src/            ← React / Kullanıcı Arayüzü
    ├── main.jsx                   ← Uygulamayı DOM'a bağlar
    ├── App.jsx                    ← Sayfa yönlendirme (Router)
    ├── index.css                  ← Tailwind direktifleri
    ├── services/api.js            ← .NET API'ye HTTP istekleri
    ├── hooks/usePrediction.js     ← Tahmin durum yönetimi
    ├── components/
    │   ├── Layout.jsx             ← Kenar menü, sayfa çerçevesi
    │   ├── StatCard.jsx           ← Dashboard istatistik kartı
    │   └── RiskBadge.jsx         ← Renkli risk etiketi (Low/Medium/High)
    └── pages/
        ├── Dashboard.jsx          ← Ana sayfa, özet istatistikler
        ├── Animals.jsx            ← Hayvan listesi, ekleme/silme
        └── Prediction.jsx         ← Tahmin formu ve sonuç
```

---

## 8. TEKNOLOJİLER VE NEDENLERİ

| Teknoloji | Ne için | Neden seçildi |
|-----------|---------|---------------|
| **XGBoost** | Mastitis tahmini | Tablolar için en iyi ML algoritması |
| **FastAPI** | Python API | Çok hızlı, otomatik dokümantasyon |
| **Pydantic** | Veri doğrulama | Python'da tip güvenliği |
| **scikit-learn** | Veri ön işleme | Standart ML kütüphanesi |
| **ASP.NET Core** | Web API | .NET'in modern web framework'ü |
| **Entity Framework** | Veritabanı | SQL yazmadan ORM ile çalışmak |
| **SQLite** | Veritabanı | Dosya tabanlı, kurulum gerektirmez |
| **React** | Kullanıcı arayüzü | Bileşen tabanlı, geniş ekosistem |
| **Tailwind CSS** | Stil | Hazır sınıflar, hızlı geliştirme |
| **Recharts** | Grafikler | React ile uyumlu grafik kütüphanesi |
| **Vite** | Build aracı | Webpack'ten çok daha hızlı |
