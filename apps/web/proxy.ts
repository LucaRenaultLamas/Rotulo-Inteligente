import type { NextRequest } from "next/server";
import { redirectKeepingCookies, updateSession } from "@/lib/supabase/proxy";

/**
 * Renova a sessão e faz a checagem otimista de login.
 * A autorização de verdade é a RLS do banco (e getCurrentMember nas páginas).
 */
export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await updateSession(request);
  const isLogin = request.nextUrl.pathname === "/login";

  if (!isSignedIn && !isLogin) return redirectKeepingCookies(request, response, "/login");
  if (isSignedIn && isLogin) return redirectKeepingCookies(request, response, "/");
  return response;
}

export const config = {
  // Fora do proxy: arquivos estáticos e a rota pública /t/[code] (anônima).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|t/).*)"],
};
