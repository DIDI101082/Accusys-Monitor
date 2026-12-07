"use client";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { useState } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const iniciarSesionSSO = async () => {
    const sb = crearClienteNavegador();
    await sb.auth.signInWithOAuth({
      provider: "azure",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  };

  const iniciarSesionEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setCargando(true);
    setError("");
    const sb = crearClienteNavegador();
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` },
    });
    setCargando(false);
    if (error) {
      setError(error.message);
    } else {
      setEnviado(true);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ background: "var(--bg-primary)", marginLeft: 0 }}>
      <div className="w-full max-w-sm p-8 rounded-xl text-center" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <div className="w-14 h-14 rounded-xl flex items-center justify-center text-xl font-bold mx-auto mb-4" style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}>
          AM
        </div>
        <h1 className="text-xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Accusys Monitor</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>Monitoreo de actividad y recursos</p>

        {/* Login con email magic link */}
        {enviado ? (
          <div className="py-4 px-3 rounded-lg mb-4" style={{ background: "rgba(52,211,153,0.1)", border: "1px solid var(--accent-green)" }}>
            <p className="text-sm" style={{ color: "var(--accent-green)" }}>
              ✓ Se envió un link de acceso a <strong>{email}</strong>
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>Revisá tu bandeja de entrada</p>
          </div>
        ) : (
          <form onSubmit={iniciarSesionEmail} className="mb-4">
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full py-2.5 px-4 rounded-lg text-sm mb-3 outline-none"
              style={{
                background: "var(--bg-primary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
              }}
              required
            />
            {error && (
              <p className="text-xs mb-2" style={{ color: "var(--accent-red)" }}>{error}</p>
            )}
            <button
              type="submit"
              disabled={cargando}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-50"
              style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}
            >
              {cargando ? "Enviando..." : "Acceder con email"}
            </button>
          </form>
        )}

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>o</span>
          <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
        </div>

        {/* Login con Microsoft SSO */}
        <button
          onClick={iniciarSesionSSO}
          className="w-full py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
          style={{ background: "transparent", color: "var(--text-primary)", border: "1px solid var(--border)" }}
        >
          <svg width="16" height="16" viewBox="0 0 21 21" fill="none"><path d="M0 0h10v10H0z" fill="#f25022"/><path d="M11 0h10v10H11z" fill="#7fba00"/><path d="M0 11h10v10H0z" fill="#00a4ef"/><path d="M11 11h10v10H11z" fill="#ffb900"/></svg>
          Iniciar sesión con Microsoft
        </button>
      </div>
    </div>
  );
}
