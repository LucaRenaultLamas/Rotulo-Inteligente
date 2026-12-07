import "server-only";
import { createClient } from "@/lib/supabase/server";

const EXPIRING_DAYS = 7;
const PENDING_LIMIT = 5;

export type PendingKind = "gravar" | "vencendo" | "consentimento" | "sem-receita";
export type PendingItem = { kind: PendingKind; key: string; item: string; subject: string; href: string };

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function check<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Falha ao carregar ${what}: ${result.error.message}`);
  return result.data as T;
}

/** Números e pendências da tela Início. A RLS limita tudo à farmácia do usuário. */
export async function getDashboard() {
  const supabase = await createClient();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const today = isoDate(now);
  const limitDate = isoDate(new Date(now.getTime() + EXPIRING_DAYS * 86_400_000));

  const count = (query: PromiseLike<{ count: number | null; error: { message: string } | null }>, what: string) =>
    Promise.resolve(query).then((r) => {
      if (r.error) throw new Error(`Falha ao contar ${what}: ${r.error.message}`);
      return r.count ?? 0;
    });

  const [activeTags, activeTagsThisMonth, activePrescriptions, prescriptionsThisMonth, toWrite, expiring, awaitingConsent, withoutPrescription] =
    await Promise.all([
      count(supabase.from("tags").select("id", { count: "exact", head: true }).eq("status", "ativa"), "tags ativas"),
      count(
        supabase.from("tags").select("id", { count: "exact", head: true }).eq("status", "ativa").gte("written_at", monthStart),
        "tags do mês",
      ),
      count(supabase.from("prescriptions").select("id", { count: "exact", head: true }).eq("status", "ativa"), "receitas ativas"),
      count(
        supabase.from("prescriptions").select("id", { count: "exact", head: true }).eq("status", "ativa").gte("created_at", monthStart),
        "receitas do mês",
      ),
      supabase.from("tags").select("id, lot, medications(name), prescriptions(patients(full_name))").eq("status", "gerada").order("created_at").limit(PENDING_LIMIT),
      supabase
        .from("prescriptions")
        .select("id, valid_until, patients(full_name), medications(name)")
        .eq("status", "ativa")
        .gte("valid_until", today)
        .lte("valid_until", limitDate)
        .order("valid_until")
        .limit(PENDING_LIMIT),
      supabase.from("consents").select("id, patients(id, full_name)").eq("status", "aguardando").order("created_at").limit(PENDING_LIMIT),
      supabase
        .from("tags")
        .select("id, lot, medications(name), prescriptions(id)")
        .in("status", ["gravada", "ativa"])
        .is("prescriptions", null)
        .order("created_at")
        .limit(PENDING_LIMIT),
    ]);

  const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  const pending: PendingItem[] = [
    ...check(toWrite, "tags a gravar").map((t) => ({
      kind: "gravar" as const,
      key: `t-${t.id}`,
      item: "Tag gerada, ainda não gravada",
      subject: [t.medications?.name, t.prescriptions[0]?.patients?.full_name].filter(Boolean).join(" · "),
      href: `/tags?id=${t.id}`,
    })),
    ...check(expiring, "receitas vencendo").map((p) => ({
      kind: "vencendo" as const,
      key: `p-${p.id}`,
      item: `Receita vence em ${daysUntil(p.valid_until as string)} dias`,
      subject: [p.patients?.full_name, p.medications?.name].filter(Boolean).join(" · "),
      href: `/receitas`,
    })),
    ...check(awaitingConsent, "consentimentos").map((c) => ({
      kind: "consentimento" as const,
      key: `c-${c.id}`,
      item: "Consentimento LGPD pendente",
      subject: c.patients?.full_name ?? "",
      href: `/pacientes/${c.patients?.id ?? ""}`,
    })),
    ...check(withoutPrescription, "tags sem receita").map((t) => ({
      kind: "sem-receita" as const,
      key: `s-${t.id}`,
      item: "Tag gravada, sem receita",
      subject: [t.medications?.name, t.lot && `lote ${t.lot}`].filter(Boolean).join(" · "),
      href: `/tags?id=${t.id}`,
    })),
  ];

  return { activeTags, activeTagsThisMonth, activePrescriptions, prescriptionsThisMonth, pending };
}
