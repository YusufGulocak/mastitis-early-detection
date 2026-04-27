import React from "react";
export default function StatCard({ title, value, subtitle, color = "blue", icon }) {
  const colors = {
    blue:   "from-blue-500 to-blue-600",
    red:    "from-red-500 to-red-600",
    yellow: "from-yellow-500 to-yellow-600",
    green:  "from-green-500 to-green-600",
  };
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
      <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center text-white text-2xl shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <p className="text-3xl font-bold text-gray-800">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}