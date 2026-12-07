"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formValues, text, type FormState } from "@/lib/validation/result";
import { parseGenerateTags } from "@/lib/validation/tag";

export async function generateTags(_previous: FormState, formData: FormData): Promise<FormState> {
  const member = await getCurrentMember();
  const parsed = parseGenerateTags(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };

  const { quantity, ...tag } = parsed.data;
  const rows = Array.from({ length: quantity }, () => ({ ...tag, pharmacy_id: member.pharmacy.id }));
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").insert(rows).select("id");
  if (error) {
    console.error("generateTags", error.code, error.message);
    return { error: "Não foi possível gerar as tags. Tente de novo.", values: formValues(formData) };
  }
  redirect(`/tags?id=${data[0].id}&geradas=${data.length}`);
}

/** Depois de gravar e testar a leitura: gerada → gravada (a 1ª leitura do paciente ativa). */
export async function confirmWritten(_previous: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id");
  if (!z.guid().safeParse(id).success) return { error: "Tag inválida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_tag_written", { tag_id: id });
  if (error) {
    if (error.code === "P0001") return { error: "Esta tag já foi confirmada como gravada." };
    console.error("confirmWritten", error.code, error.message);
    return { error: "Não foi possível confirmar a gravação. Tente de novo." };
  }
  refresh();
  return { success: "Gravação confirmada. A tag fica Ativa na primeira leitura do paciente." };
}
