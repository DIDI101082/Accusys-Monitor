import { crearCliente } from "@/lib/supabase/server";
import { formatMinutos } from "@/lib/utils";
import DashboardCharts from "@/components/dashboard/DashboardCharts";
import ActividadReciente from "@/components/dashboard/ActividadReciente";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const sb = await crearCliente();
  const hoy = new Date().toISOString().split("T")[0];
  const hace7 = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  // Métricas principales
  const [{ count: totalUsuarios }, { count: sesionesHoy }, actividadHoy, eventosHoy] = await Promise.all([
    sb.from("usuarios").select("*", { count: "exact", head: true }).eq("habilitado", true),
    sb.from("sesiones").select("*", { count: "exact", head: true }).gte("inicio", hoy),
    sb.from("actividad_apps").select("duracion_min, idle").gte("inicio", hoy),
    sb.from("eventos_ad").select("*", { count: "exact", head: true }).gte("timestamp", hoy),
  ]);

  const minActivos = actividadHoy.data?.filter((a) => !a.idle).reduce((s, a) => s + (a.duracion_min || 0), 0) ?? 0;
  const minIdle = actividadHoy.data?.filter((a) => a.idle).reduce((s, a) => s + (a.duracion_min || 0), 0) ?? 0;

  // Top apps hoy
  const { data: topApps } = await sb
    .from("actividad_apps")
    .select("proceso, categoria, duracion_min")
    .gte("inicio", hoy)
    .eq("idle", false);

  const appMap = new Map<string, { proceso: string; categoria: string; min: number }>();
  topApps?.forEach((a) => {
    const key = a.proceso;
    const prev = appMap.get(key) || { proceso: a.proceso, categoria: a.categoria || "Otro", min: 0 };
    prev.min += a.duracion_min || 0;
    appMap.set(key, prev);
  });
  const topAppsList = [...appMap.values()].sort((a, b) => b.min - a.min).slice(0, 8);

  // Horas por categoría últimos 7 días
  const { data: porCategoria } = await sb
    .from("actividad_apps")
    .select("categoria, duracion_min")
    .gte("inicio", hace7)
    .eq("idle", false);

  const catMap = new Map<string, number>();
  porCategoria?.forEach((a) => {
    catMap.set(a.categoria || "Otro", (catMap.get(a.categoria || "Otro") || 0) + (a.duracion_min || 0));
  });
  const categorias = [...catMap.entries()].map(([cat, min]) => ({ categoria: cat, horas: Math.round(min / 6) / 10 })).sort((a, b) => b.horas - a.horas);

  // Usuarios más activos hoy
  const { data: activosPorUsuario } = await sb
    .from("actividad_apps")
    .select("usuario_id, usuarios(nombre, departamento), duracion_min, idle")
    .gte("inicio", hoy)
    .eq("idle", false)
    .limit(500);

  const userMap = new Map<string, { nombre: string; depto: string; min: number }>();
  activosPorUsuario?.forEach((a: any) => {
    const uid = a.usuario_id;
    const prev = userMap.get(uid) || { nombre: a.usuarios?.nombre || "?", depto: a.usuarios?.departamento || "", min: 0 };
    prev.min += a.duracion_min || 0;
    userMap.set(uid, prev);
  });
  const topUsuarios = [...userMap.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.min - a.min)
    .slice(0, 6);

  const metricas = [
    { label: "Recursos activos", valor: String(totalUsuarios ?? 0), icono: "👤", color: "var(--accent-blue)" },
    { label: "Sesiones hoy", valor: String(sesionesHoy ?? 0), icono: "🖥️", color: "var(--accent-green)" },
    { label: "Tiempo activo hoy", valor: formatMinutos(minActivos), icono: "⚡", color: "var(--accent-amber)" },
    { label: "Tiempo idle hoy", valor: formatMinutos(minIdle), icono: "💤", color: "var(--accent-red)" },
    { label: "Eventos AD hoy", valor: String(eventosHoy.count ?? 0), icono: "🔐", color: "var(--accent-purple)" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Dashboard</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Monitoreo de actividad en tiempo real</p>
        </div>
        <div className="text-xs px-3 py-1.5 rounded-full" style={{ background: "rgba(52, 211, 153, 0.1)", color: "var(--accent-green)" }}>
          ● Agentes conectados
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        {metricas.map((m) => (
          <div key={m.label} className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 mb-2">
              <span>{m.icono}</span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>{m.label}</span>
            </div>
            <div className="text-2xl font-bold" style={{ color: m.color }}>{m.valor}</div>
          </div>
        ))}
      </div>

      {/* Charts y actividad */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="col-span-2">
          <DashboardCharts categorias={categorias} topApps={topAppsList.map((a) => ({ name: a.proceso, value: a.min, cat: a.categoria }))} />
        </div>
        <div>
          <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
            <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Top recursos hoy</h3>
            <div className="space-y-3">
              {topUsuarios.map((u) => (
                <div key={u.id} className="flex items-center justify-between">
                  <div>
                    <div className="text-sm" style={{ color: "var(--text-primary)" }}>{u.nombre}</div>
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>{u.depto}</div>
                  </div>
                  <div className="text-sm font-medium" style={{ color: "var(--accent-blue)" }}>{formatMinutos(u.min)}</div>
                </div>
              ))}
              {topUsuarios.length === 0 && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Sin actividad registrada hoy</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Actividad reciente */}
      <ActividadReciente />
    </div>
  );
}
