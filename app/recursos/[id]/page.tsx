import { crearCliente } from "@/lib/supabase/server";
import { formatMinutos, formatFecha, formatHora, colorCategoria, iconoEvento, iniciales } from "@/lib/utils";
import Link from "next/link";
import TimelineChart from "@/components/recursos/TimelineChart";

export const dynamic = "force-dynamic";

export default async function RecursoDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await crearCliente();
  const hoy = new Date().toISOString().split("T")[0];
  const hace7 = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  const { data: usuario } = await sb.from("usuarios").select("*").eq("id", id).single();
  if (!usuario) return <div style={{ color: "var(--text-muted)" }}>Usuario no encontrado</div>;

  // Actividad últimos 7 días
  const { data: actividad } = await sb
    .from("actividad_apps")
    .select("*")
    .eq("usuario_id", id)
    .gte("inicio", hace7)
    .order("inicio", { ascending: false });

  // Sesiones últimos 7 días
  const { data: sesiones } = await sb
    .from("sesiones")
    .select("*")
    .eq("usuario_id", id)
    .gte("inicio", hace7)
    .order("inicio", { ascending: false });

  // Eventos AD últimos 7 días
  const { data: eventos } = await sb
    .from("eventos_ad")
    .select("*")
    .eq("usuario_id", id)
    .gte("timestamp", hace7)
    .order("timestamp", { ascending: false })
    .limit(20);

  // Resumen por día
  const diasMap = new Map<string, { activo: number; idle: number; apps: Set<string> }>();
  actividad?.forEach((a) => {
    const dia = new Date(a.inicio).toISOString().split("T")[0];
    const prev = diasMap.get(dia) || { activo: 0, idle: 0, apps: new Set() };
    if (a.idle) prev.idle += a.duracion_min || 0;
    else { prev.activo += a.duracion_min || 0; prev.apps.add(a.proceso); }
    diasMap.set(dia, prev);
  });
  const diasResumen = [...diasMap.entries()]
    .map(([dia, v]) => ({ dia, ...v, apps: v.apps.size }))
    .sort((a, b) => b.dia.localeCompare(a.dia));

  // Top apps por categoría
  const catMap = new Map<string, number>();
  actividad?.filter((a) => !a.idle).forEach((a) => {
    catMap.set(a.categoria || "Otro", (catMap.get(a.categoria || "Otro") || 0) + (a.duracion_min || 0));
  });
  const categorias = [...catMap.entries()].map(([cat, min]) => ({ cat, min })).sort((a, b) => b.min - a.min);

  // Actividad de hoy para timeline
  const actHoy = actividad?.filter((a) => a.inicio.startsWith(hoy)) || [];

  const totalActivo = actividad?.filter((a) => !a.idle).reduce((s, a) => s + (a.duracion_min || 0), 0) ?? 0;
  const totalIdle = actividad?.filter((a) => a.idle).reduce((s, a) => s + (a.duracion_min || 0), 0) ?? 0;
  const sesionAbierta = sesiones?.find((s) => !s.fin);

  return (
    <div>
      <Link href="/recursos" className="text-xs mb-4 inline-block" style={{ color: "var(--text-muted)" }}>← Volver a recursos</Link>

      {/* Header del recurso */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold" style={{ background: "var(--bg-tertiary)", color: "var(--accent-blue)" }}>
          {iniciales(usuario.nombre)}
        </div>
        <div className="flex-1">
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>{usuario.nombre}</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {usuario.cargo || "Sin cargo"} · {usuario.departamento || "Sin depto"} · {usuario.sam_account_name}
          </p>
        </div>
        <span
          className="text-xs px-3 py-1 rounded-full"
          style={{
            background: sesionAbierta ? "rgba(52, 211, 153, 0.1)" : "rgba(100, 116, 139, 0.1)",
            color: sesionAbierta ? "var(--accent-green)" : "var(--text-muted)",
          }}
        >
          {sesionAbierta ? `● Online — ${sesionAbierta.hostname}` : "Offline"}
        </span>
      </div>

      {/* Métricas 7 días */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Tiempo activo (7d)", valor: formatMinutos(totalActivo), color: "var(--accent-blue)" },
          { label: "Tiempo idle (7d)", valor: formatMinutos(totalIdle), color: "var(--accent-red)" },
          { label: "Sesiones (7d)", valor: String(sesiones?.length ?? 0), color: "var(--accent-green)" },
          { label: "Eventos AD (7d)", valor: String(eventos?.length ?? 0), color: "var(--accent-purple)" },
        ].map((m) => (
          <div key={m.label} className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
            <div className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{m.label}</div>
            <div className="text-xl font-bold" style={{ color: m.color }}>{m.valor}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Timeline de hoy */}
        <div className="col-span-2 rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Actividad de hoy</h3>
          <TimelineChart data={actHoy.map((a) => ({ hora: formatHora(a.inicio), proceso: a.proceso, cat: a.categoria || "Otro", idle: a.idle }))} />
        </div>

        {/* Distribución por categoría */}
        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Uso por categoría (7d)</h3>
          <div className="space-y-2">
            {categorias.map((c) => {
              const pct = totalActivo > 0 ? Math.round((c.min / totalActivo) * 100) : 0;
              return (
                <div key={c.cat}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: "var(--text-secondary)" }}>{c.cat}</span>
                    <span style={{ color: "var(--text-muted)" }}>{formatMinutos(c.min)} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full" style={{ background: "var(--bg-tertiary)" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: colorCategoria(c.cat) }} />
                  </div>
                </div>
              );
            })}
            {categorias.length === 0 && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Sin actividad</p>}
          </div>
        </div>
      </div>

      {/* Resumen por día + Eventos AD */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Resumen diario (7d)</h3>
          <table>
            <thead><tr><th>Fecha</th><th>Activo</th><th>Idle</th><th>Apps</th></tr></thead>
            <tbody>
              {diasResumen.map((d) => (
                <tr key={d.dia}>
                  <td style={{ color: "var(--text-primary)" }}>{formatFecha(d.dia)}</td>
                  <td style={{ color: "var(--accent-blue)" }}>{formatMinutos(d.activo)}</td>
                  <td style={{ color: "var(--text-muted)" }}>{formatMinutos(d.idle)}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{d.apps}</td>
                </tr>
              ))}
              {diasResumen.length === 0 && <tr><td colSpan={4} className="text-center py-4" style={{ color: "var(--text-muted)" }}>Sin datos</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Eventos de AD</h3>
          <div className="space-y-2">
            {eventos?.map((e) => (
              <div key={e.id} className="flex items-center gap-2 py-1" style={{ borderBottom: "1px solid var(--border)" }}>
                <span className="text-sm">{iconoEvento(e.tipo)}</span>
                <div className="flex-1">
                  <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>{e.tipo}</span>
                  {e.detalle && <span className="text-xs ml-1" style={{ color: "var(--text-muted)" }}>— {e.detalle}</span>}
                </div>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>{formatFecha(e.timestamp)} {formatHora(e.timestamp)}</span>
              </div>
            ))}
            {(!eventos || eventos.length === 0) && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Sin eventos</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
