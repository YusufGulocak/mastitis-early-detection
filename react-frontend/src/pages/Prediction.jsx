import React from "react";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getAnimal } from "../services/api";
import { usePrediction } from "../hooks/usePrediction";
import RiskBadge from "../components/RiskBadge";

const INITIAL_FORM = {
  somaticCellCount: "",
  milkConductivity: "",
  milkTemperature: "",
  milkPh: "",
  milkYield: "",
  clotting: "0",
  daysInMilk: "",
};

function Field({ label, name, value, onChange, unit, min, max, step = "any", hint }) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {unit && <span className="text-gray-400 font-normal ml-1">({unit})</span>}
      </label>
      <input
        type="number" name={name} value={value} onChange={onChange}
        min={min} max={max} step={step}
        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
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
      <div>
        <div className="flex justify-between text-sm font-medium text-gray-700 mb-1">
          <span>Mastitis Olasılığı</span>
          <span>{(result.mastitisProbability * 100).toFixed(1)}%</span>
        </div>
        <div className="h-3 rounded-full bg-gray-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              result.riskLevel === "HIGH" ? "bg-red-500" :
              result.riskLevel === "MEDIUM" ? "bg-yellow-500" : "bg-green-500"
            }`}
            style={{ width: `${result.mastitisProbability * 100}%` }}
          />
        </div>
      </div>
      <p className="text-sm text-gray-700 font-medium">{result.recommendation}</p>
    </div>
  );
}

export default function PredictionPage() {
  const { id: animalId } = useParams();
  const [animal, setAnimal] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const { result, loading, error, runPrediction } = usePrediction();

  useEffect(() => {
    if (animalId && animalId !== "0") {
      getAnimal(animalId).then(setAnimal).catch(() => {});
    }
  }, [animalId]);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      cowId: animal?.tagNo,
      somaticCellCount: parseFloat(form.somaticCellCount),
      milkConductivity: parseFloat(form.milkConductivity),
      milkTemperature: parseFloat(form.milkTemperature),
      milkPh: parseFloat(form.milkPh),
      milkYield: parseFloat(form.milkYield),
      clotting: parseInt(form.clotting),
      daysInMilk: parseInt(form.daysInMilk),
    };
    await runPrediction(animalId, payload);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-xl">🐄</div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {animal ? `${animal.tagNo} — Mastitis Tahmini` : "Mastitis Tahmini"}
          </h1>
          {animal && <p className="text-gray-500 text-sm">{animal.breed} · {animal.lactationNumber}. laktasyon</p>}
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-700 mb-5">Ölçüm Değerleri</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="SCC" name="somaticCellCount" value={form.somaticCellCount} onChange={handleChange} unit="hücre/mL" min="0" hint="Normal: 200 altı" />
              <Field label="İletkenlik" name="milkConductivity" value={form.milkConductivity} onChange={handleChange} unit="mS/cm" min="0" step="0.1" hint="Normal: 4-5.5" />
              <Field label="Sıcaklık" name="milkTemperature" value={form.milkTemperature} onChange={handleChange} unit="°C" min="30" max="45" step="0.1" hint="Normal: 35-37" />
              <Field label="pH" name="milkPh" value={form.milkPh} onChange={handleChange} min="5.5" max="8.5" step="0.01" hint="Normal: 6.4-6.8" />
              <Field label="Süt Verimi" name="milkYield" value={form.milkYield} onChange={handleChange} unit="litre" min="0" step="0.1" />
              <Field label="Laktasyondaki Gün" name="daysInMilk" value={form.daysInMilk} onChange={handleChange} min="1" max="400" />
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">Pıhtılaşma Testi</label>
              <div className="flex gap-4">
                {[{ val: "0", label: "Yok (Negatif)" }, { val: "1", label: "Var (Pozitif)" }].map(({ val, label }) => (
                  <label key={val} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="clotting" value={val} checked={form.clotting === val}
                      onChange={handleChange} className="accent-blue-600" />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
            {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>}
            <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition">
              {loading ? "Tahmin yapılıyor..." : "Mastitis Riski Tahmin Et"}
            </button>
          </form>
        </div>
        <div>
          {result ? <ResultCard result={result} /> : (
            <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">🔬</p>
              <p className="text-sm">Formu doldurup tahmin yaptırın</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}