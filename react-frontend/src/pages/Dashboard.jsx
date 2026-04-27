import React from "react";
import { useEffect, useState } from "react";
import { getDashboard, getAnimals } from "../services/api";
import StatCard from "../components/StatCard";
import RiskBadge from "../components/RiskBadge";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [animals, setAnimals] = useState([]);

  useEffect(() => {
    getDashboard().then(setSummary).catch(() => {});
    getAnimals().then(setAnimals).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 text-sm">Günlük mastitis risk özeti</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🐄" title="Toplam Hayvan"  value={summary?.totalAnimals ?? 0}    color="blue"   />
        <StatCard icon="🔴" title="Yüksek Risk"    value={summary?.highRiskToday ?? 0}   color="red"    subtitle="Bugün" />
        <StatCard icon="🟡" title="Orta Risk"       value={summary?.mediumRiskToday ?? 0} color="yellow" subtitle="Bugün" />
        <StatCard icon="🟢" title="Düşük Risk"      value={summary?.lowRiskToday ?? 0}    color="green"  subtitle="Bugün" />
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">Hayvanlar</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-100">
              <th className="pb-3">Küpe No</th>
              <th className="pb-3">Irk</th>
              <th className="pb-3">Laktasyon</th>
              <th className="pb-3">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {animals.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="py-3 font-semibold">{a.tagNo}</td>
                <td className="py-3 text-gray-600">{a.breed}</td>
                <td className="py-3 text-gray-600">{a.lactationNumber}. laktasyon</td>
                <td className="py-3">
                  <a href={`/predict/${a.id}`} className="text-blue-600 hover:underline">Tahmin Yap →</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}