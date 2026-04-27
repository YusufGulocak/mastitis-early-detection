import { Link, useLocation } from "react-router-dom";

const NAV = [
  { to: "/",         label: "Dashboard",  icon: "📊" },
  { to: "/animals",  label: "Hayvanlar",  icon: "🐄" },
  { to: "/predict/0",label: "Tahmin Yap", icon: "🔬" },
];

export default function Layout({ children }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col shrink-0">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white text-lg">🐄</div>
            <div>
              <p className="font-bold text-gray-800 text-sm leading-none">Mastitis</p>
              <p className="text-xs text-gray-400 mt-0.5">Tahmin Sistemi</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map(({ to, label, icon }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to.split("/0")[0]);
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-800"
                }`}
              >
                <span className="text-base">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Alt bilgi */}
        <div className="p-4 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center">v1.0.0 · XGBoost</p>
        </div>
      </aside>

      {/* Ana içerik */}
      <main className="flex-1 p-8 overflow-auto">
        {children}
      </main>
    </div>
  );
}
