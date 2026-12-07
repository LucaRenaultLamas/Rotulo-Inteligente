import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@rotulo/db";
import { supabaseEnv } from "@/lib/env";
import { REMEMBER_COOKIE, sessionCookieOptions } from "./session-cookies";

/**
 * Cliente Supabase com a sessão do usuário (RLS sempre ativa).
 * A chave service_role nunca é usada no app.
 */
export async function createClient() {
  // Dados do Supabase são sempre por requisição (o cliente lê o relógio para validar o token).
  await connection();
  const store = await cookies();
  const remember = store.get(REMEMBER_COOKIE)?.value !== "0";

  return createServerClient<Database>(supabaseEnv.url, supabaseEnv.publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            store.set(name, value, sessionCookieOptions(options, remember));
          }
        } catch {
          // Chamado de um Server Component, que não pode gravar cookies.
          // O proxy.ts já renova a sessão a cada requisição, então é seguro ignorar.
        }
      },
    },
  });
}
