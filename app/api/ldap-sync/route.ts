import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";
import ldap from "ldapjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const igual = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

interface ADUser {
  sam_account_name: string;
  nombre: string;
  email: string | null;
  cargo: string | null;
  departamento: string | null;
  oficina: string | null;
  habilitado: boolean;
  dn: string;
}

function ldapSearch(): Promise<ADUser[]> {
  return new Promise((resolve, reject) => {
    const client = ldap.createClient({ url: process.env.LDAP_URL! });

    client.bind(process.env.LDAP_BIND_DN!, process.env.LDAP_BIND_PASSWORD!, (err) => {
      if (err) { client.destroy(); return reject(new Error(`LDAP bind falló: ${err.message}`)); }

      const opts: ldap.SearchOptions = {
        filter: process.env.LDAP_USER_FILTER || "(objectClass=user)",
        scope: "sub",
        attributes: [
          "sAMAccountName", "displayName", "givenName", "sn", "mail",
          "title", "department", "physicalDeliveryOfficeName",
          "userAccountControl", "distinguishedName"
        ],
      };

      const usuarios: ADUser[] = [];

      client.search(process.env.LDAP_BASE_DN!, opts, (err, res) => {
        if (err) { client.destroy(); return reject(err); }

        res.on("searchEntry", (entry) => {
          const attr = (name: string) => {
            const a = entry.ppiAttributes?.find((x: any) => x.type === name) ?? entry.attributes?.find((x: any) => x.type === name);
            const vals = a?.values ?? a?._vals?.map((v: Buffer) => v.toString()) ?? [];
            return vals[0] ?? null;
          };

          const sam = attr("sAMAccountName");
          if (!sam) return;

          const uac = parseInt(attr("userAccountControl") ?? "0", 10);
          const disabled = (uac & 2) !== 0; // ACCOUNTDISABLE flag

          usuarios.push({
            sam_account_name: sam,
            nombre: attr("displayName") || `${attr("givenName") || ""} ${attr("sn") || ""}`.trim() || sam,
            email: attr("mail"),
            cargo: attr("title"),
            departamento: attr("department"),
            oficina: attr("physicalDeliveryOfficeName"),
            habilitado: !disabled,
            dn: attr("distinguishedName") || "",
          });
        });

        res.on("error", (err) => { client.destroy(); reject(err); });
        res.on("end", () => { client.destroy(); resolve(usuarios); });
      });
    });
  });
}

async function sincronizar() {
  const usuarios = await ldapSearch();
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

  let creados = 0, actualizados = 0, errores = 0;

  for (const u of usuarios) {
    const { data: existente } = await sb
      .from("usuarios")
      .select("id")
      .eq("sam_account_name", u.sam_account_name)
      .maybeSingle();

    if (existente) {
      const { error } = await sb
        .from("usuarios")
        .update({ ...u, updated_at: new Date().toISOString() })
        .eq("id", existente.id);
      if (error) errores++; else actualizados++;
    } else {
      const { error } = await sb.from("usuarios").insert(u);
      if (error) errores++; else creados++;
    }
  }

  return { total: usuarios.length, creados, actualizados, errores };
}

// Vercel Cron: llega con "Authorization: Bearer <CRON_SECRET>"
export async function GET(req: Request) {
  const clave = process.env.CRON_SECRET;
  if (!clave || !igual(req.headers.get("authorization") ?? "", `Bearer ${clave}`)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const resultado = await sincronizar();
    return NextResponse.json(resultado);
  } catch (e) {
    return NextResponse.json({ error: String((e as Error).message).slice(0, 300) }, { status: 500 });
  }
}

// Manual desde la app (solo administradores)
export async function POST() {
  // Para ejecutar manualmente desde la app, necesitaría auth de usuario
  // Por ahora se usa el GET con CRON_SECRET
  return NextResponse.json({ error: "Usar GET con CRON_SECRET o ejecutar desde la app" }, { status: 405 });
}
