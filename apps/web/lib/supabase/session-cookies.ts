import type { CookieOptions } from "@supabase/ssr";

/** "0" quando o usuário desmarcou "Manter conectado" no login. */
export const REMEMBER_COOKIE = "ri_manter_conectado";

/** Sem "Manter conectado", os cookies da sessão viram cookies de sessão do navegador. */
export function sessionCookieOptions(options: CookieOptions, remember: boolean): CookieOptions {
  if (remember) return options;
  return { ...options, maxAge: undefined, expires: undefined };
}
