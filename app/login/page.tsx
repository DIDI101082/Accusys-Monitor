"use client";
import { crearClienteNavegador } from "@/lib/supabase/client";

export default function Login() {
  const iniciarSesion = async () => {
    const sb = crearClienteNavegador();
    await sb.auth.signInWithOAuth({
      provider: "azure",
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ background: "var(--bg-primary)", marginLeft: 0 }}>
      <div className="w-full max-w-sm p-8 rounded-xl text-center" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
        <div className="w-14 h-14 rounded-xl flex items-center justify-center text-xl font-bold mx-auto mb-4" style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}>
          AM
        </div>
        <h1 className="text-xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Accusys Monitor</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>Monitoreo de actividad y recursos</p>
        <button
          onClick={iniciarSesion}
          className="w-full py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
          style={{ background: "var(--accent-blue)", color: "var(--bg-primary)" }}
        >
          <svg width="16" height="16" viewBox="0 0 21 21" fill="none"><path d="M0 0h10v10H0z" fill="#f25022"/><path d="M11 0h10v10H11z" fill="#7fba00"/><path d="M0 11h10v10H0z" fill="#00a4ef"/><path d="M11 11h10v10H11z" fill="#ffb900"/></svg>
          Iniciar sesión con Microsoft
        </button>
      </div>
    </div>
  );
}
