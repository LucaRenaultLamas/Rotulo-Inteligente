import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@rotulo/db";
import { supabaseEnv } from "@/lib/env";

/** Cliente anônimo (sem sessão) para a rota pública /t/[code]. */
export function createAnonClient() {
  return createClient<Database>(supabaseEnv.url, supabaseEnv.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
