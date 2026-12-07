import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const LIST_COLUMNS =
  "id, name, active_ingredient, concentration, form, default_dose, default_frequency_period, default_frequency_times, status, tags(count)";

/** Sem acento e em minúsculas, para a busca. */
function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Medicamentos da farmácia (RLS), com o número de tags. Busca por nome ou princípio ativo. */
export async function listMedications(query = "") {
  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").select(LIST_COLUMNS).order("name");
  if (error) throw new Error(`Falha ao listar medicamentos: ${error.message}`);
  const term = normalize(query.trim());
  return data
    .map(({ tags, ...medication }) => ({ ...medication, tagCount: tags[0]?.count ?? 0 }))
    .filter((m) => !term || normalize(`${m.name} ${m.active_ingredient ?? ""}`).includes(term));
}

export type MedicationListItem = Awaited<ReturnType<typeof listMedications>>[number];

export async function getMedication(id: string) {
  if (!z.guid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Falha ao carregar o medicamento: ${error.message}`);
  return data;
}

export type Medication = NonNullable<Awaited<ReturnType<typeof getMedication>>>;
