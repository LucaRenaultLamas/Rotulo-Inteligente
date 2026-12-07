"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseMedication } from "@/lib/validation/medication";
import { formValues, type FormState } from "@/lib/validation/result";

const SAVE_ERROR = "Não foi possível salvar o medicamento. Tente de novo.";

export async function saveMedication(_previous: FormState, formData: FormData): Promise<FormState> {
  const member = await getCurrentMember();
  const parsed = parseMedication(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, error: "Confira os campos destacados.", values: formValues(formData) };

  const publish = formData.get("intent") === "publicar";
  const idField = formData.get("id");
  const id = typeof idField === "string" && idField ? idField : null;
  if (id && !z.guid().safeParse(id).success) return { error: SAVE_ERROR };

  const supabase = await createClient();
  const values = { ...parsed.data, ...(publish ? { status: "publicado" as const } : {}) };
  const result = id
    ? await supabase.from("medications").update(values).eq("id", id).select("id").single()
    : await supabase
        .from("medications")
        .insert({ ...values, pharmacy_id: member.pharmacy.id })
        .select("id")
        .single();

  if (result.error) {
    console.error("saveMedication", result.error.code, result.error.message);
    return { error: SAVE_ERROR, values: formValues(formData) };
  }
  redirect(`/medicamentos?id=${result.data.id}&salvo=1`);
}
