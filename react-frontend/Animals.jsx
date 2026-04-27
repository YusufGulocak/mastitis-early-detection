import { useState, useEffect } from "react";
import { getAnimals, createAnimal, deleteAnimal } from "../services/api";
import RiskBadge from "../components/RiskBadge";

const EMPTY_FORM = { tagNo: "", breed: "", birthYear: "", lactationNumber: "" };

export default function Animals() {
  const [animals, setAnimals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const load = () => getAnimals().then(setAnimals);
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createAnimal({
        tagNo:           form.tagNo,
        breed:           form.breed,
        birthYear:       parseInt(form.birthYear),
        lactationNumber: parseInt(form.lactationNumber),
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bu hayvanı silmek istediğinizden emin misiniz?")) return;
    await deleteAnimal(id);
    load();
  };

  const filtered = animals.filter(a =>
    a.tagNo.toLowerCase().includes(search.toLowerCase()) ||
    a.breed.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Başlık + Arama + Yeni */}
      <div className="flex items-center gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Hayvanlar</h1>
          <p className="text-gray-500 text-sm">{animals.length} kayıtlı hayvan</p>
        </div>
        <div className="flex-1 min-w-48">
          <input
            type="text"
            placeholder="Küpe no veya ırk ara..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition flex items-center gap-2"
        >
          {showForm ? "✕ İptal" : "+ Yeni Hayvan"}
        </button>
      </div>

      {/* Yeni hayvan formu */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-blue-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-700 mb-4">Yeni Hayvan Ekle</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Küpe No",       name: "tagNo",           type: "text",   placeholder: "TR123456" },
              { label: "Irk",            name: "breed",           type: "text",   placeholder: "Holstein" },
              { label: "Doğum Yılı",    name: "birthYear",       type: "number", placeholder: "2020" },
              { label: "Laktasyon No",  name: "lactationNumber", type: "number", placeholder: "1" },
            ].map(({ label, name, type, placeholder }) => (
              <div key={name} className="space-y-1">
                <label className="text-sm font-medium text-gray-700">{label}</label>
                <input
                  type={type}
                  required
                  value={form[name]}
                  onChange={e => setForm(p => ({ ...p, [name]: e.target.value }))}
                  placeholder={placeholder}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>
        </form>
      )}

      {/* Tablo */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-gray-500 border-b border-gray-100">
              <th className="px-6 py-4 font-medium">Küpe No</th>
              <th className="px-6 py-4 font-medium">Irk</th>
              <th className="px-6 py-4 font-medium">Doğum</th>
              <th className="px-6 py-4 font-medium">Laktasyon</th>
              <th className="px-6 py-4 font-medium">Son Risk</th>
              <th className="px-6 py-4 font-medium">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map(a => (
              <tr key={a.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 font-semibold text-gray-800">{a.tagNo}</td>
                <td className="px-6 py-4 text-gray-600">{a.breed}</td>
                <td className="px-6 py-4 text-gray-600">{a.birthYear}</td>
                <td className="px-6 py-4 text-gray-600">{a.lactationNumber}.</td>
                <td className="px-6 py-4"><RiskBadge level="LOW" /></td>
                <td className="px-6 py-4 flex gap-3">
                  <a
                    href={`/predict/${a.id}`}
                    className="text-blue-600 hover:text-blue-800 font-medium transition"
                  >Tahmin →</a>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="text-red-400 hover:text-red-600 transition"
                  >Sil</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  Hayvan bulunamadı
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
