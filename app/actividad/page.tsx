import { crearCliente } from "@/lib/supabase/server";
import { formatHora, formatFecha, colorCategoria, iniciales } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Actividad() {
  const sb = await crearCliente();
  const hoy = new Date().toISOString().split("T")[0];

  const { data: actividad } = await sb
    .from("actividad_apps")
    .select("*, usuarios(nombre, departamento)")
    .gte("inicio", hoy)
    .eq("idle", false)
    .order("inicio", { ascending: false })
    .limit(100);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Actividad</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Feed de actividad de hoy en tiempo real</p>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <table>
          <thead>
            <tr>
              <th>Hora</th>
              <th>Recurso</th>
              <th>Aplicación</th>
              <th>Título</th>
              <th>Categoría</th>
              <th>Equipo</th>
            </tr>
          </thead>
          <tbody>
            {actividad?.map((a: any) => (
              <tr key={a.id}>
                <td style={{ color: "var(--text-muted)" }}>{formatHora(a.inicio)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px]" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}>
                      {iniciales(a.usuarios?.nombre || "?")}
                    </div>
                    <span style={{ color: "var(--text-primary)" }}>{a.usuarios?.nombre || "?"}</span>
                  </div>
                </td>
                <td style={{ color: "var(--text-primary)" }}>{a.proceso}</td>
                <td className="max-w-[200px] truncate" style={{ color: "var(--text-secondary)" }}>{a.titulo || "—"}</td>
                <td>
                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: `${colorCategoria(a.categoria)}15`, color: colorCategoria(a.categoria) }}>
                    {a.categoria || "Otro"}
                  </span>
                </td>
                <td style={{ color: "var(--text-muted)" }}>{a.hostname}</td>
              </tr>
            ))}
            {(!actividad || actividad.length === 0) && (
              <tr><td colSpan={6} className="text-center py-8" style={{ color: "var(--text-muted)" }}>
                Sin actividad registrada hoy. Verificá que el agente esté instalado en las PCs.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
