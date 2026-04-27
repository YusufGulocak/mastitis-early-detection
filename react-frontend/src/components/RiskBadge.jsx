import React from "react";
const config = {
  HIGH:   { label: "Yüksek Risk", bg: "bg-red-100",    text: "text-red-700",    border: "border-red-300",    dot: "bg-red-500"    },
  MEDIUM: { label: "Orta Risk",   bg: "bg-yellow-100", text: "text-yellow-700", border: "border-yellow-300", dot: "bg-yellow-500" },
  LOW:    { label: "Düşük Risk",  bg: "bg-green-100",  text: "text-green-700",  border: "border-green-300",  dot: "bg-green-500"  },
};

export default function RiskBadge({ level, showLabel = true }) {
  const c = config[level] ?? config.LOW;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-sm font-medium ${c.bg} ${c.text} ${c.border}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
      {showLabel && c.label}
    </span>
  );
}