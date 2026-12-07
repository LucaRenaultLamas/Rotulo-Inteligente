import type { CookieOptions } from "@supabase/ssr";

/** "0" quando o usuário desmarcou "Manter conectado" no login. */
export const REMEMBER_COOKIE = "ri_manter_conectado";

/**
 * Opções dos cookies da sessão Supabase. O app só usa o cliente no servidor, então
 * os cookies ficam fora do alcance do JavaScript (httpOnly) e só trafegam por HTTPS
 * em produção. Sem "Manter conectado", viram cookies de sessão do navegador.
 */
export function sessionCookieOptions(options: CookieOptions, remember: boolean, production = process.env.NODE_ENV === "production"): CookieOptions {
  const hardened = { ...options, httpOnly: true, secure: production || options.secure };
  return remember ? hardened : { ...hardened, maxAge: undefined, expires: undefined };
}
