import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Enums } from "@rotulo/db";
import { createClient } from "@/lib/supabase/server";

export type Role = Enums<"pharmacy_role">;

export type Member = {
  userId: string;
  name: string;
  role: Role;
  pharmacy: { id: string; name: string; cnpj: string };
};

export const ROLE_LABEL: Record<Role, string> = {
  atendente: "Atendente",
  farmaceutico: "Farmacêutico(a)",
  admin: "Administração",
};

/**
 * Usuário logado e sua farmácia. Redireciona para /login sem sessão.
 * No M1 cada usuário pertence a uma farmácia; se houver mais, usa a primeira.
 */
export const getCurrentMember = cache(async (): Promise<Member> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const { data: membership, error } = await supabase
    .from("pharmacy_members")
    .select("role, pharmacies(id, name, cnpj)")
    .eq("user_id", claims.sub)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Falha ao carregar a farmácia do usuário: ${error.message}`);
  if (!membership?.pharmacies) redirect("/login?erro=sem-farmacia");

  const metadata = (claims.user_metadata ?? {}) as { full_name?: unknown };
  const name = typeof metadata.full_name === "string" && metadata.full_name.trim() ? metadata.full_name : String(claims.email ?? "");

  return { userId: claims.sub, name, role: membership.role, pharmacy: membership.pharmacies };
});
