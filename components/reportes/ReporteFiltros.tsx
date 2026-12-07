"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Props {
  desde: string;
  hasta: string;
  depto: string;
  deptos: string[];
}

export default function ReporteFiltros({ desde, hasta, depto, deptos }: Props) {
  const router = useRouter();
  const [d, setD] = useState(desde);
  const [h, setH] = useState(hasta);
  const [dp, setDp] = useState(depto);

  const aplicar = () => {
    const params = new URLSearchParams();
    if (d) params.set("desde", d);
    if (h) params.set("hasta", h);
    if (dp) params.set("depto", dp);
    router.push(`/reportes?${params.toString()}`);
  };

  const inputStyle = {
    background: "var(--bg-tertiary)",
    border: "1px solid var(--border)",
    color: "var(--text-primary)",
    borderRadius: "0.375rem",
    padding: "0.375rem 0.75rem",
    fontSize: "0.8125rem",
  };

  return (
    <div className="flex items-center gap-3 mb-4 p-3 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
      <label className="text-xs" style={{ color: "var(--text-muted)" }}>Desde</label>
      <input type="date" value={d} onChange={(e) => setD(e.target.value)} style={inputStyle} />
      <label className="text-xs" style={{ color: "var(--text-muted)" }}>Hasta</label>
      <input type="date" value={h} onChange={(e) => setH(e.target.value)} style={inputStyle} />
      <label className="text-xs" style={{ color: "var(--text-muted)" }}>Departamento</label>
      <select value={dp} onChange={(e) => setDp(e.target.value)} style={inputStyle}>
        <option value="">Todos</option>
        {deptos.map((d) => <option key={d} value={d}>{d}</option>)}
      </select>
      <button
        onClick={aplicar}
        className="px-4 py-1.5 rounded text-xs font-medium cursor-pointer"
        style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}
      >
        Aplicar
      </button>
    </div>
  );
}
