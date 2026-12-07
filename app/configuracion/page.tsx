import { crearCliente } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Configuracion() {
  const sb = await crearCliente();
  const { data: categorias } = await sb.from("categorias_apps").select("*").order("categoria");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Configuración</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Categorías de aplicaciones y ajustes del sistema</p>
      </div>

      {/* Estado del sistema */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-2" style={{ color: "var(--text-primary)" }}>Agente PowerShell</h3>
          <p className="text-xs mb-2" style={{ color: "var(--text-secondary)" }}>
            Script que se instala en cada PC via GPO. Reporta la app activa cada 5 minutos.
          </p>
          <code className="text-xs block p-2 rounded" style={{ background: "var(--bg-primary)", color: "var(--accent-blue)" }}>
            agente\instalar.ps1
          </code>
        </div>
        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-2" style={{ color: "var(--text-primary)" }}>Sync LDAP</h3>
          <p className="text-xs mb-2" style={{ color: "var(--text-secondary)" }}>
            Sincronización diaria de usuarios desde Active Directory. Se ejecuta automáticamente a las 8:00.
          </p>
          <code className="text-xs block p-2 rounded" style={{ background: "var(--bg-primary)", color: "var(--accent-green)" }}>
            Cron: 0 8 * * *
          </code>
        </div>
        <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium mb-2" style={{ color: "var(--text-primary)" }}>Variables requeridas</h3>
          <div className="text-xs space-y-1" style={{ color: "var(--text-secondary)" }}>
            <div>LDAP_URL</div>
            <div>LDAP_BIND_DN</div>
            <div>LDAP_BIND_PASSWORD</div>
            <div>LDAP_BASE_DN</div>
            <div>AGENT_SECRET</div>
            <div>CRON_SECRET</div>
          </div>
        </div>
      </div>

      {/* Categorías de apps */}
      <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <div className="p-4" style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>Categorías de aplicaciones</h3>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Mapeo automático de procesos a categorías. Editá directamente en Supabase.</p>
        </div>
        <table>
          <thead><tr><th>Patrón</th><th>Categoría</th><th>Descripción</th></tr></thead>
          <tbody>
            {categorias?.map((c) => (
              <tr key={c.id}>
                <td><code className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--bg-primary)", color: "var(--accent-blue)" }}>{c.patron}</code></td>
                <td style={{ color: "var(--text-primary)" }}>{c.categoria}</td>
                <td style={{ color: "var(--text-secondary)" }}>{c.descripcion || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
