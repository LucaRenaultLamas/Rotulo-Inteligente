import "server-only";
import { createClient } from "@/lib/supabase/server";

function check<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Falha ao carregar ${what}: ${result.error.message}`);
  return result.data as T;
}

function age(birthDate: string, today: Date): number {
  const birth = new Date(`${birthDate}T00:00:00`);
  let years = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) years -= 1;
  return years;
}

/** Opções do formulário de nova receita (tudo filtrado pela RLS). */
export async function getPrescriptionFormData() {
  const supabase = await createClient();
  const [patients, medications, tags] = await Promise.all([
    supabase.from("patients").select("id, full_name, birth_date, consents(status, health_data)").order("full_name"),
    supabase
      .from("medications")
      .select("id, name, active_ingredient, concentration, form, default_dose, default_frequency_period, default_frequency_times, default_duration_value, default_duration_unit")
      .eq("status", "publicado")
      .order("name"),
    supabase.from("tags").select("id, code, status, medication_id, prescriptions(id)").in("status", ["gravada", "ativa"]).order("created_at"),
  ]);
  const today = new Date();
  return {
    today: today.toISOString().slice(0, 10),
    patients: check(patients, "pacientes").map((p) => ({
      id: p.id,
      name: p.full_name,
      age: age(p.birth_date, today),
      consented: p.consents.some((c) => c.status === "consentiu" && c.health_data),
    })),
    medications: check(medications, "medicamentos"),
    freeTags: check(tags, "tags")
      .filter((t) => t.prescriptions.length === 0)
      .map(({ id, code, status, medication_id }) => ({ id, code, status, medication_id })),
  };
}

export type PrescriptionFormData = Awaited<ReturnType<typeof getPrescriptionFormData>>;

export async function listPrescriptions() {
  const supabase = await createClient();
  const result = await supabase
    .from("prescriptions")
    .select("id, issued_at, valid_until, status, prescriber_name, patients(id, full_name), medications(name), tags(id, code, status)")
    .order("created_at", { ascending: false });
  return check(result, "receitas");
}
