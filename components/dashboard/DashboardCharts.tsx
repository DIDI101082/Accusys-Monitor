"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { colorCategoria } from "@/lib/utils";

interface Props {
  categorias: { categoria: string; horas: number }[];
  topApps: { name: string; value: number; cat: string }[];
}

export default function DashboardCharts({ categorias, topApps }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Horas por categoría */}
      <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Horas por categoría (7 días)</h3>
        {categorias.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categorias} dataKey="horas" nameKey="categoria" cx="50%" cy="50%" outerRadius={80} strokeWidth={0}>
                {categorias.map((c) => (
                  <Cell key={c.categoria} fill={colorCategoria(c.categoria)} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: "#1E293B", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${v}h`, ""]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: "#94A3B8" }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[220px] flex items-center justify-center text-xs" style={{ color: "var(--text-muted)" }}>Sin datos</div>
        )}
      </div>

      {/* Top apps */}
      <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Top aplicaciones hoy</h3>
        {topApps.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topApps} layout="vertical" margin={{ left: 10, right: 10 }}>
              <XAxis type="number" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={80} tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#1E293B", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${Math.round(v / 60 * 10) / 10}h`, "Tiempo"]}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={18}>
                {topApps.map((a) => (
                  <Cell key={a.name} fill={colorCategoria(a.cat)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[220px] flex items-center justify-center text-xs" style={{ color: "var(--text-muted)" }}>Sin datos</div>
        )}
      </div>
    </div>
  );
}
