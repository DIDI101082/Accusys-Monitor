import { crearCliente } from "@/lib/supabase/server";
import { formatMinutos, iniciales } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Recursos() {
  const sb = await crearCliente();
  const hoy = new Date().toISOString().split("T")[0];

  const { data: usuarios } = await sb
    .from("usuarios")
    .select("*")
    .eq("habilitado", true)
    .order("nombre");

  // Actividad de hoy por usuario
  const { data: actividad } = await sb
    .from("actividad_apps")
    .select("usuario_id, duracion_min, idle")
    .gte("inicio", hoy);

  const actMap = new Map<string, { activo: number; idle: number }>();
  actividad?.forEach((a) => {
    const prev = actMap.get(a.usuario_id) || { activo: 0, idle: 0 };
    if (a.idle) prev.idle += a.duracion_min || 0;
    else prev.activo += a.duracion_min || 0;
    actMap.set(a.usuario_id, prev);
  });

  // Sesiones abiertas (online ahora)
  const { data: sesAbiertas } = await sb
    .from("sesiones")
    .select("usuario_id")
    .is("fin", null)
    .gte("inicio", hoy);
  const online = new Set(sesAbiertas?.map((s) => s.usuario_id));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Recursos</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {usuarios?.length ?? 0} personas sincronizadas desde Active Directory
          </p>
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <table>
          <thead>
            <tr>
              <th>Recurso</th>
              <th>Departamento</th>
              <th>Cargo</th>
              <th>Estado</th>
              <th>Activo hoy</th>
              <th>Idle hoy</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {usuarios?.map((u) => {
              const act = actMap.get(u.id) || { activo: 0, idle: 0 };
              const isOnline = online.has(u.id);
              return (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium"
                        style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}
                      >
                        {iniciales(u.nombre)}
                      </div>
                      <div>
                        <div className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{u.nombre}</div>
                        <div className="text-xs" style={{ color: "var(--text-muted)" }}>{u.sam_account_name}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{u.departamento || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{u.cargo || "—"}</td>
                  <td>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: isOnline ? "rgba(52, 211, 153, 0.1)" : "rgba(100, 116, 139, 0.1)",
                        color: isOnline ? "var(--accent-green)" : "var(--text-muted)",
                      }}
                    >
                      {isOnline ? "● Online" : "Offline"}
                    </span>
                  </td>
                  <td style={{ color: "var(--accent-blue)" }}>{formatMinutos(act.activo)}</td>
                  <td style={{ color: "var(--text-muted)" }}>{formatMinutos(act.idle)}</td>
                  <td>
                    <Link
                      href={`/recursos/${u.id}`}
                      className="text-xs px-3 py-1 rounded"
                      style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}
                    >
                      Ver detalle
                    </Link>
                  </td>
                </tr>
              );
            })}
            {(!usuarios || usuarios.length === 0) && (
              <tr><td colSpan={7} className="text-center py-8" style={{ color: "var(--text-muted)" }}>
                No hay usuarios sincronizados. Configurá las variables LDAP y ejecutá la sincronización.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
