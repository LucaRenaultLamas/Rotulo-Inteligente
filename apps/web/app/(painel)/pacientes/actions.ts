"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parsePatient } from "@/lib/validation/patient";
import { checked, formValues, text, type FormState } from "@/lib/validation/result";

const GENERIC_ERROR = "Não foi possível salvar. Confira os dados e tente de novo.";

function idFrom(formData: FormData, key = "id"): string | null {
  const value = text(formData, key);
  return z.guid().safeParse(value).success ? value : null;
}

function fail(where: string, error: { code?: string; message: string }, formData?: FormData): FormState {
  if (error.code === "23505" && error.message.includes("cpf")) {
    return { fieldErrors: { cpf: "Já existe um paciente com este CPF nesta farmácia." }, values: formData && formValues(formData) };
  }
  console.error(where, error.code, error.message);
  return { error: GENERIC_ERROR, values: formData && formValues(formData) };
}

export async function createPatient(_previous: FormState, formData: FormData): Promise<FormState> {
  const member = await getCurrentMember();
  const parsed = parsePatient(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, error: "Confira os campos destacados.", values: formValues(formData) };

  const p = parsed.data;
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("register_patient", {
    p_pharmacy_id: member.pharmacy.id,
    p_full_name: p.full_name,
    p_birth_date: p.birth_date,
    p_phone: p.phone,
    p_email: p.email ?? undefined,
    p_cpf: p.cpf ?? undefined,
    p_caregiver_name: p.caregiver_name ?? undefined,
    p_caregiver_phone: p.caregiver_phone ?? undefined,
    p_health_data: p.health_data,
    p_caregiver_sharing: p.caregiver_sharing,
  });
  if (error) return fail("createPatient", error, formData);
  redirect(`/pacientes/${id}?salvo=1`);
}

export async function updatePatient(_previous: FormState, formData: FormData): Promise<FormState> {
  const id = idFrom(formData);
  if (!id) return { error: GENERIC_ERROR };
  const parsed = parsePatient(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, error: "Confira os campos destacados.", values: formValues(formData) };

  // Os itens do consentimento não mudam por aqui.
  const { full_name, birth_date, phone, email, cpf, caregiver_name, caregiver_phone } = parsed.data;
  const patient = { full_name, birth_date, phone, email, cpf, caregiver_name, caregiver_phone };
  const supabase = await createClient();
  const { data, error } = await supabase.from("patients").update(patient).eq("id", id).select("id");
  if (error) return fail("updatePatient", error, formData);
  if (data.length === 0) return { error: "Paciente não encontrado.", values: formValues(formData) };
  refresh();
  return { success: "Dados do paciente salvos." };
}

/** Termo impresso assinado no balcão: aguardando → consentiu. */
export async function confirmConsent(_previous: FormState, formData: FormData): Promise<FormState> {
  const id = idFrom(formData);
  if (!id) return { error: GENERIC_ERROR };
  const healthData = checked(formData, "health_data");
  const caregiverSharing = checked(formData, "caregiver_sharing");
  if (!healthData) {
    return { error: "Sem a autorização para dados de saúde não é possível vincular receitas. Marque o item se o paciente assinou." };
  }
  if (caregiverSharing && !text(formData, "has_caregiver_phone")) {
    return { error: "Para compartilhar avisos, cadastre antes o celular do cuidador." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("consents")
    .update({ health_data: healthData, caregiver_sharing: caregiverSharing, status: "consentiu" })
    .eq("id", id)
    .eq("status", "aguardando")
    .select("id");
  if (error) return fail("confirmConsent", error);
  if (data.length === 0) return { error: "Este consentimento não está mais aguardando assinatura." };
  refresh();
  return { success: "Consentimento registrado." };
}

export async function revokeConsent(formData: FormData): Promise<void> {
  const id = idFrom(formData);
  if (!id) return;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("consents")
    .update({ status: "revogado" })
    .eq("id", id)
    .neq("status", "revogado")
    .select("id");
  if (error || data.length === 0) {
    if (error) fail("revokeConsent", error);
    throw new Error("Não foi possível registrar a revogação.");
  }
  refresh();
}

/** Novo consentimento (após revogação), na versão mais recente do termo. */
export async function requestConsent(formData: FormData): Promise<void> {
  const member = await getCurrentMember();
  const patientId = idFrom(formData, "patient_id");
  if (!patientId) return;
  const supabase = await createClient();
  const { data: term, error: termError } = await supabase
    .from("consent_terms")
    .select("version")
    .order("published_at", { ascending: false })
    .limit(1)
    .single();
  if (termError) {
    fail("requestConsent", termError);
    throw new Error("Nenhum termo de consentimento publicado.");
  }
  const { error } = await supabase.from("consents").insert({
    pharmacy_id: member.pharmacy.id,
    patient_id: patientId,
    term_version: term.version,
    health_data: false,
    method: "impresso",
  });
  if (error) {
    fail("requestConsent", error);
    throw new Error("Não foi possível abrir um novo consentimento.");
  }
  refresh();
}
