/** Formatea minutos a "Xh Ym" */
export function formatMinutos(min: number | null): string {
  if (!min) return "0m";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/** Formatea fecha a "7 dic 2026" */
export function formatFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

/** Formatea hora a "14:30" */
export function formatHora(fecha: string): string {
  return new Date(fecha).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

/** Color por categoría */
export function colorCategoria(cat: string): string {
  const colores: Record<string, string> = {
    Office: "#38BDF8",
    Navegador: "#A78BFA",
    Comunicación: "#34D399",
    Desarrollo: "#FBBF24",
    Remoto: "#F87171",
    Sistema: "#64748B",
  };
  return colores[cat] || "#94A3B8";
}

/** Icono por tipo de evento AD */
export function iconoEvento(tipo: string): string {
  const iconos: Record<string, string> = {
    LOGIN: "🟢",
    LOGOUT: "🔴",
    LOCKOUT: "🔒",
    FAILED_LOGIN: "⚠️",
    PASSWORD_RESET: "🔑",
    GROUP_CHANGE: "👥",
  };
  return iconos[tipo] || "📋";
}

/** Genera iniciales de un nombre */
export function iniciales(nombre: string): string {
  return nombre.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);
}
