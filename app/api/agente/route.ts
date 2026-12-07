import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const igual = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

const sb = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

// Categorizar app según la tabla categorias_apps
async function categorizar(proceso: string): Promise<string> {
  const { data } = await sb().from("categorias_apps").select("patron, categoria");
  if (!data) return "Otro";
  const match = data.find((c) => proceso.toLowerCase().includes(c.patron.toLowerCase()));
  return match?.categoria ?? "Otro";
}

// Buscar o crear usuario por sam_account_name
async function buscarUsuario(sam: string): Promise<string | null> {
  const { data } = await sb().from("usuarios").select("id").eq("sam_account_name", sam).maybeSingle();
  if (data) return data.id;
  // Auto-crear si no existe (se completará con el sync LDAP)
  const { data: nuevo, error } = await sb()
    .from("usuarios")
    .insert({ sam_account_name: sam, nombre: sam })
    .select("id")
    .single();
  if (error) return null;
  return nuevo.id;
}

export async function POST(req: Request) {
  // Autenticar agente
  const secret = process.env.AGENT_SECRET;
  if (!secret) return NextResponse.json({ error: "AGENT_SECRET no configurado" }, { status: 500 });
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ") || !igual(auth.slice(7), secret)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { tipo, usuario, hostname, ip, timestamp } = body;

    if (!usuario || !hostname || !timestamp) {
      return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });
    }

    const usuarioId = await buscarUsuario(usuario);
    if (!usuarioId) {
      return NextResponse.json({ error: "No se pudo resolver el usuario" }, { status: 400 });
    }

    const client = sb();

    if (tipo === "sesion") {
      const evento = body.evento; // LOGIN o LOGOUT
      if (evento === "LOGIN") {
        // Crear nueva sesión
        await client.from("sesiones").insert({
          usuario_id: usuarioId,
          hostname,
          ip,
          inicio: timestamp,
        });
      } else if (evento === "LOGOUT") {
        // Cerrar la sesión abierta más reciente de este usuario+hostname
        const { data: sesion } = await client
          .from("sesiones")
          .select("id")
          .eq("usuario_id", usuarioId)
          .eq("hostname", hostname)
          .is("fin", null)
          .order("inicio", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (sesion) {
          await client.from("sesiones").update({ fin: timestamp }).eq("id", sesion.id);
        }
      }
      return NextResponse.json({ ok: true, evento });
    }

    if (tipo === "actividad") {
      const { app } = body;
      if (!app?.proceso) {
        return NextResponse.json({ error: "Falta app.proceso" }, { status: 400 });
      }
      const categoria = await categorizar(app.proceso);
      await client.from("actividad_apps").insert({
        usuario_id: usuarioId,
        hostname,
        proceso: app.proceso,
        titulo: app.titulo?.substring(0, 500) || null,
        categoria,
        inicio: timestamp,
        duracion_min: 5,
        idle: app.idle || false,
      });
      return NextResponse.json({ ok: true, categoria });
    }

    return NextResponse.json({ error: "Tipo no reconocido" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: String((e as Error).message).slice(0, 300) }, { status: 500 });
  }
}
