import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getAnimal } from "../services/api";
import { usePrediction } from "../hooks/usePrediction";
import RiskBadge from "../components/RiskBadge";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

const INITIAL_FORM = {
  somaticCellCount:    "",
  milkConductivity:    "",
  milkTemperature:     "",
  milkYield:           "",
  milkYieldChangePct:  "0",
  lactationNumber:     "",
  daysInMilk:          "",
  scc7DayAvg:          "",
  yield7DayAvg:        "",
};

function Field({ label, name, value, onChange, unit, min, max, step = "any", hint }) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {unit && <span className="text-gray-400 font-normal ml-1">({unit})</span>}
      </label>
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
        placeholder="—"
      />
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function ResultCard({ result }) {
  const colors = {
    HIGH:   { bg: "bg-red-50",    border: "border-red-200",    icon: "🚨" },
    MEDIUM: { bg: "bg-yellow-50", border: "border-yellow-200", icon: "⚠️" },
    LOW:    { bg: "bg-green-50",  border: "border-green-200",  icon: "✅" },
  };
  const c = colors[result.riskLevel] ?? colors.LOW;

  return (
    <div className={`rounded-2xl border p-6 ${c.bg} ${c.border} space-y-4`}>
      <div className="flex items-center justify-between">
        <span className="text-2xl">{c.icon}</span>
        <RiskBadge level={result.riskLevel} />
      </div>

      {/* Olasılık göstergesi */}
      <div>
        <div className="flex justify-between text-sm font-medium text-gray-700 mb-1">
          <span>Mastitis Olasılığı</span>
          <span>{(result.mastitisProbability * 100).toFixed(1)}%</span>
        </div>
        <div className="h-3 rounded-full bg-gray-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              result.riskLevel === "HIGH"   ? "bg-red-500" :
              result.riskLevel === "MEDIUM" ? "bg-yellow-500" :
              "bg-green-500"
            }`}
            style={{ width: `${result.mastitisProbability * 100}%` }}
          />
        </div>
      </div>

      <p className="text-sm text-gray-700 font-medium">{result.recommendation}</p>
      <p className="text-xs text-gray-400">Model: {result.modelVersion}</p>
    </div>
  );
}

export default function PredictionPage() {
  const { id: animalId } = useParams();
  const [animal, setAnimal]   = useState(null);
  const [form,   setForm]     = useState(INITIAL_FORM);
  const { result, history, loading, error, runPrediction, loadHistory } = usePrediction();

  useEffect(() => {
    if (animalId) {
      getAnimal(animalId).then(setAnimal);
      loadHistory(animalId);
    }
  }, [animalId]);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      cowId:              animal?.tagNo,
      somaticCellCount:   parseFloat(form.somaticCellCount),
      milkConductivity:   parseFloat(form.milkConductivity),
      milkTemperature:    parseFloat(form.milkTemperature),
      milkYield:          parseFloat(form.milkYield),
      milkYieldChangePct: parseFloat(form.milkYieldChangePct) || 0,
      lactationNumber:    parseInt(form.lactationNumber),
      daysInMilk:         parseInt(form.daysInMilk),
      scc7DayAvg:         form.scc7DayAvg ? parseFloat(form.scc7DayAvg) : null,
      yield7DayAvg:       form.yield7DayAvg ? parseFloat(form.yield7DayAvg) : null,
    };
    await runPrediction(animalId, payload);
    loadHistory(animalId);
  };

  // Geçmiş grafik verisi
  const chartData = history.map((h, i) => ({
    name: `#${history.length - i}`,
    oran: +(h.mastitisProbability * 100).toFixed(1),
  })).reverse();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-xl">🐄</div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {animal ? `${animal.tagNo} — Mastitis Tahmini` : "Mastitis Tahmini"}
          </h1>
          {animal && (
            <p className="text-gray-500 text-sm">{animal.breed} · {animal.lactationNumber}. laktasyon</p>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Form */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-700 mb-5">Ölçüm Değerleri</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Somatik Hücre Sayısı" name="somaticCellCount" value={form.somaticCellCount}
                onChange={handleChange} unit="hücre/mL" min="0"
                hint="Normal: <200.000, Şüpheli: 200-400k, Yüksek: >400k"
              />
              <Field
                label="İletkenlik" name="milkConductivity" value={form.milkConductivity}
                onChange={handleChange} unit="mS/cm" min="0" step="0.1"
              />
              <Field
                label="Süt Sıcaklığı" name="milkTemperature" value={form.milkTemperature}
                onChange={handleChange} unit="°C" min="35" max="42" step="0.1"
              />
              <Field
                label="Günlük Süt Verimi" name="milkYield" value={form.milkYield}
                onChange={handleChange} unit="litre" min="0" step="0.1"
              />
              <Field
                label="Verim Değişimi" name="milkYieldChangePct" value={form.milkYieldChangePct}
                onChange={handleChange} unit="%" step="0.1"
                hint="Önceki güne göre % fark"
              />
              <Field
                label="Laktasyon No" name="lactationNumber" value={form.lactationNumber}
                onChange={handleChange} min="1" max="10"
              />
              <Field
                label="Laktasyondaki Gün" name="daysInMilk" value={form.daysInMilk}
                onChange={handleChange} min="1" max="400"
              />
              <Field
                label="7g SCC Ort." name="scc7DayAvg" value={form.scc7DayAvg}
                onChange={handleChange} unit="hücre/mL" min="0"
                hint="İsteğe bağlı"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Tahmin yapılıyor...
                </>
              ) : "🔍 Mastitis Riski Tahmin Et"}
            </button>
          </form>
        </div>

        {/* Sonuç + Geçmiş */}
        <div className="space-y-4">
          {result ? (
            <ResultCard result={result} />
          ) : (
            <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">🔬</p>
              <p className="text-sm">Formu doldurup tahmin yaptırın</p>
            </div>
          )}

          {/* Geçmiş grafik */}
          {chartData.length > 1 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">Geçmiş Tahminler</h3>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v) => [`${v}%`, "Mastitis Olasılığı"]} />
                  <ReferenceLine y={75} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "Yüksek", position: "right", fontSize: 10 }} />
                  <ReferenceLine y={45} stroke="#eab308" strokeDasharray="4 4" label={{ value: "Orta", position: "right", fontSize: 10 }} />
                  <Line type="monotone" dataKey="oran" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
