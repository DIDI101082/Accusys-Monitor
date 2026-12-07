import { crearCliente } from "@/lib/supabase/server";
import { formatMinutos, iniciales, colorCategoria } from "@/lib/utils";
import ReporteFiltros from "@/components/reportes/ReporteFiltros";

export const dynamic = "force-dynamic";

export default async function Reportes({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string; depto?: string }> }) {
  const sp = await searchParams;
  const sb = await crearCliente();

  const hasta = sp.hasta || new Date().toISOString().split("T")[0];
  const desde = sp.desde || new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];

  // Usuarios
  let query = sb.from("usuarios").select("*").eq("habilitado", true);
  if (sp.depto) query = query.eq("departamento", sp.depto);
  const { data: usuarios } = await query.order("nombre");

  // Actividad en el rango
  const { data: actividad } = await sb
    .from("actividad_apps")
    .select("usuario_id, proceso, categoria, duracion_min, idle")
    .gte("inicio", desde)
    .lte("inicio", `${hasta}T23:59:59`);

  // Resumen por usuario
  const userStats = new Map<string, { activo: number; idle: number; apps: Set<string>; cats: Map<string, number> }>();
  actividad?.forEach((a) => {
    const prev = userStats.get(a.usuario_id) || { activo: 0, idle: 0, apps: new Set(), cats: new Map() };
    if (a.idle) prev.idle += a.duracion_min || 0;
    else {
      prev.activo += a.duracion_min || 0;
      prev.apps.add(a.proceso);
      prev.cats.set(a.categoria || "Otro", (prev.cats.get(a.categoria || "Otro") || 0) + (a.duracion_min || 0));
    }
    userStats.set(a.usuario_id, prev);
  });

  // Departamentos disponibles
  const { data: deptos } = await sb.from("usuarios").select("departamento").not("departamento", "is", null);
  const deptosUnicos = [...new Set(deptos?.map((d) => d.departamento).filter(Boolean))].sort();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Reportes</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Análisis de actividad por período y departamento</p>
      </div>

      <ReporteFiltros desde={desde} hasta={hasta} depto={sp.depto || ""} deptos={deptosUnicos} />

      <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <table>
          <thead>
            <tr>
              <th>Recurso</th>
              <th>Departamento</th>
              <th>Tiempo activo</th>
              <th>Tiempo idle</th>
              <th>% Productivo</th>
              <th>Apps usadas</th>
              <th>Categoría principal</th>
            </tr>
          </thead>
          <tbody>
            {usuarios?.map((u) => {
              const stats = userStats.get(u.id) || { activo: 0, idle: 0, apps: new Set(), cats: new Map() };
              const total = stats.activo + stats.idle;
              const pct = total > 0 ? Math.round((stats.activo / total) * 100) : 0;
              const topCat = [...stats.cats.entries()].sort((a, b) => b[1] - a[1])[0];

              return (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px]" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}>
                        {iniciales(u.nombre)}
                      </div>
                      <span style={{ color: "var(--text-primary)" }}>{u.nombre}</span>
                    </div>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{u.departamento || "—"}</td>
                  <td style={{ color: "var(--accent-blue)" }}>{formatMinutos(stats.activo)}</td>
                  <td style={{ color: "var(--text-muted)" }}>{formatMinutos(stats.idle)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full" style={{ background: "var(--bg-tertiary)" }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct > 70 ? "var(--accent-green)" : pct > 40 ? "var(--accent-amber)" : "var(--accent-red)" }} />
                      </div>
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>{pct}%</span>
                    </div>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{stats.apps.size}</td>
                  <td>
                    {topCat ? (
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: `${colorCategoria(topCat[0])}15`, color: colorCategoria(topCat[0]) }}>
                        {topCat[0]}
                      </span>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
