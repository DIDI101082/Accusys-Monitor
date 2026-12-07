"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/recursos", label: "Recursos", icon: "👤" },
  { href: "/actividad", label: "Actividad", icon: "⚡" },
  { href: "/reportes", label: "Reportes", icon: "📈" },
  { href: "/configuracion", label: "Configuración", icon: "⚙️" },
];

export default function Sidebar() {
  const path = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 flex flex-col" style={{ background: "var(--bg-secondary)", borderRight: "1px solid var(--border)" }}>
      {/* Logo */}
      <div className="p-5 flex items-center gap-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}>
          AM
        </div>
        <div>
          <div className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Accusys</div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>Monitor</div>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 py-3">
        {nav.map((item) => {
          const activo = item.href === "/" ? path === "/" : path.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors"
              style={{
                color: activo ? "var(--accent-blue)" : "var(--text-secondary)",
                background: activo ? "rgba(56, 189, 248, 0.08)" : "transparent",
                borderRight: activo ? "2px solid var(--accent-blue)" : "2px solid transparent",
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 text-xs" style={{ color: "var(--text-muted)", borderTop: "1px solid var(--border)" }}>
        Accusys Technology
      </div>
    </aside>
  );
}
