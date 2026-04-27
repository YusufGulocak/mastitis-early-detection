import { useEffect, useState } from "react";
import { getDashboard, getAnimals } from "../services/api";
import StatCard from "../components/StatCard";
import RiskBadge from "../components/RiskBadge";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDashboard(), getAnimals()])
      .then(([s, a]) => { setSummary(s); setAnimals(a); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 text-sm">Günlük mastitis risk özeti</p>
      </div>

      {/* Stat kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🐄" title="Toplam Hayvan"  value={summary?.totalAnimals}   color="blue"   />
        <StatCard icon="🔴" title="Yüksek Risk"    value={summary?.highRiskToday}  color="red"    subtitle="Bugün" />
        <StatCard icon="🟡" title="Orta Risk"       value={summary?.mediumRiskToday} color="yellow" subtitle="Bugün" />
        <StatCard icon="🟢" title="Düşük Risk"      value={summary?.lowRiskToday}   color="green"  subtitle="Bugün" />
      </div>

      {/* Haftalık trend grafiği */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">7 Günlük Risk Trendi</h2>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={summary?.weeklyTrend || []}>
            <defs>
              <linearGradient id="gradRed"    x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}   />
              </linearGradient>
              <linearGradient id="gradYellow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#eab308" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#eab308" stopOpacity={0}   />
              </linearGradient>
              <linearGradient id="gradGreen"  x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Area type="monotone" dataKey="high"   name="Yüksek" stroke="#ef4444" fill="url(#gradRed)"    strokeWidth={2} />
            <Area type="monotone" dataKey="medium" name="Orta"   stroke="#eab308" fill="url(#gradYellow)" strokeWidth={2} />
            <Area type="monotone" dataKey="low"    name="Düşük"  stroke="#22c55e" fill="url(#gradGreen)"  strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Hayvan listesi (son tahminleriyle) */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">Hayvanlar</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-100">
                <th className="pb-3 font-medium">Küpe No</th>
                <th className="pb-3 font-medium">Irk</th>
                <th className="pb-3 font-medium">Laktasyon</th>
                <th className="pb-3 font-medium">Durum</th>
                <th className="pb-3 font-medium">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {animals.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 font-semibold text-gray-800">{a.tagNo}</td>
                  <td className="py-3 text-gray-600">{a.breed}</td>
                  <td className="py-3 text-gray-600">{a.lactationNumber}. laktasyon</td>
                  <td className="py-3"><RiskBadge level="LOW" /></td>
                  <td className="py-3">
                    <a href={`/predict/${a.id}`} className="text-blue-600 hover:underline font-medium">
                      Tahmin Yap →
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
