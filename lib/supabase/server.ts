import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function crearCliente() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
          try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
          catch { /* Server Component — ignorar */ }
        },
      },
    }
  );
}

export async function getPerfil() {
  const sb = await crearCliente();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { user: null, perfil: null };
  const { data: perfil } = await sb.from("usuarios").select("*").eq("email", user.email).maybeSingle();
  return { user, perfil };
}
