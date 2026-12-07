import "server-only";
import { z } from "zod";
import type { Enums } from "@rotulo/db";
import { createClient } from "@/lib/supabase/server";

export type ConsentStatus = Enums<"consent_status">;

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Consentimento vigente: o mais recente (só um pode estar aberto por paciente). */
function latest<T extends { created_at: string }>(rows: T[]): T | null {
  return rows.reduce<T | null>((acc, row) => (!acc || row.created_at > acc.created_at ? row : acc), null);
}

export async function listPatients(query = "") {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("patients")
    .select("id, full_name, birth_date, phone, caregiver_name, consents(status, created_at)")
    .order("full_name");
  if (error) throw new Error(`Falha ao listar pacientes: ${error.message}`);
  const term = normalize(query.trim());
  const digits = query.replace(/\D/g, "");
  return data
    .map(({ consents, ...patient }) => ({ ...patient, consentStatus: latest(consents)?.status ?? null }))
    .filter((p) => !term || normalize(p.full_name).includes(term) || (digits.length >= 4 && p.phone.includes(digits)));
}

export async function getPatient(id: string) {
  if (!z.guid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("patients")
    .select("*, consents(id, status, health_data, caregiver_sharing, method, term_version, granted_at, revoked_at, created_at)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Falha ao carregar o paciente: ${error.message}`);
  if (!data) return null;
  const { consents, ...patient } = data;
  return { ...patient, consent: latest(consents) };
}

export type Patient = NonNullable<Awaited<ReturnType<typeof getPatient>>>;
export type Consent = NonNullable<Patient["consent"]>;

/** Texto do termo na versão registrada no consentimento. */
export async function getTerm(version: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("consent_terms").select("version, body").eq("version", version).maybeSingle();
  if (error) throw new Error(`Falha ao carregar o termo: ${error.message}`);
  return data;
}
