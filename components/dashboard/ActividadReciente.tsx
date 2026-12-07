import { crearCliente } from "@/lib/supabase/server";
import { formatHora, iconoEvento } from "@/lib/utils";

export default async function ActividadReciente() {
  const sb = await crearCliente();
  const { data: eventos } = await sb
    .from("eventos_ad")
    .select("*, usuarios(nombre)")
    .order("timestamp", { ascending: false })
    .limit(10);

  return (
    <div className="rounded-lg p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
      <h3 className="text-sm font-medium mb-3" style={{ color: "var(--text-primary)" }}>Eventos recientes de AD</h3>
      {eventos && eventos.length > 0 ? (
        <div className="space-y-2">
          {eventos.map((e: any) => (
            <div key={e.id} className="flex items-center gap-3 py-1.5" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className="text-sm">{iconoEvento(e.tipo)}</span>
              <div className="flex-1 min-w-0">
                <span className="text-sm" style={{ color: "var(--text-primary)" }}>
                  {e.usuarios?.nombre || e.sam_account_name}
                </span>
                <span className="text-xs ml-2" style={{ color: "var(--text-muted)" }}>{e.tipo}</span>
                {e.detalle && <span className="text-xs ml-2" style={{ color: "var(--text-secondary)" }}>— {e.detalle}</span>}
              </div>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>{formatHora(e.timestamp)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>Sin eventos recientes</p>
      )}
    </div>
  );
}
