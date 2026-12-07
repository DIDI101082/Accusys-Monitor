"use client";
import { colorCategoria } from "@/lib/utils";

interface Props {
  data: { hora: string; proceso: string; cat: string; idle: boolean }[];
}

export default function TimelineChart({ data }: Props) {
  if (data.length === 0) {
    return <div className="h-32 flex items-center justify-center text-xs" style={{ color: "var(--text-muted)" }}>Sin actividad registrada hoy</div>;
  }

  return (
    <div className="space-y-1">
      {data.slice(0, 20).map((item, i) => (
        <div key={i} className="flex items-center gap-2 py-1">
          <span className="text-xs w-12 shrink-0" style={{ color: "var(--text-muted)" }}>{item.hora}</span>
          <div
            className="h-3 rounded-full"
            style={{
              width: item.idle ? "8px" : "40px",
              background: item.idle ? "var(--bg-tertiary)" : colorCategoria(item.cat),
              opacity: item.idle ? 0.5 : 1,
            }}
          />
          <span className="text-xs truncate" style={{ color: item.idle ? "var(--text-muted)" : "var(--text-secondary)" }}>
            {item.idle ? "Inactivo" : `${item.proceso}`}
          </span>
          {!item.idle && (
            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: `${colorCategoria(item.cat)}20`, color: colorCategoria(item.cat), fontSize: "10px" }}>
              {item.cat}
            </span>
          )}
        </div>
      ))}
      {data.length > 20 && (
        <p className="text-xs pt-2" style={{ color: "var(--text-muted)" }}>+ {data.length - 20} registros más</p>
      )}
    </div>
  );
}
