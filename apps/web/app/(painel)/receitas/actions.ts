"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { detectFileType, MAX_UPLOAD_BYTES, stripMetadata, type UploadType } from "@/lib/upload";
import { parsePrescription } from "@/lib/validation/prescription";
import { formValues, type FormState } from "@/lib/validation/result";

const BUCKET = "prescription-photos";
const GENERIC_ERROR = "Não foi possível salvar a receita. Tente de novo.";

type Photo = { bytes: Uint8Array; type: UploadType };

/** Lê, confere o tipo real e limpa os metadados da foto. */
async function readPhoto(value: FormDataEntryValue | null): Promise<{ photo: Photo | null; error?: string }> {
  if (!(value instanceof File) || value.size === 0) return { photo: null };
  if (value.size > MAX_UPLOAD_BYTES) return { photo: null, error: "A foto passa de 10 MB. Envie um arquivo menor." };
  const raw = new Uint8Array(await value.arrayBuffer());
  const type = detectFileType(raw);
  if (!type) return { photo: null, error: "Envie a foto em JPG, PNG ou PDF." };
  try {
    return { photo: { bytes: stripMetadata(raw, type), type } };
  } catch {
    return { photo: null, error: "Não conseguimos ler a imagem. Tire outra foto e tente de novo." };
  }
}

function friendly(error: { code?: string; message: string }): FormState {
  if (error.message.includes("consentimento")) {
    return { fieldErrors: { patient_id: "Paciente sem consentimento LGPD. Registre o consentimento na ficha do paciente." } };
  }
  if (error.message.includes("outro medicamento")) return { fieldErrors: { tag: "Esta tag é de outro medicamento." } };
  if (error.code === "23505") return { fieldErrors: { tag: "Esta tag já está vinculada a outra receita." } };
  console.error("createPrescription", error.code, error.message);
  return { error: GENERIC_ERROR };
}

export async function createPrescription(_previous: FormState, formData: FormData): Promise<FormState> {
  const member = await getCurrentMember();
  const values = formValues(formData);
  const activate = formData.get("intent") === "ativar";

  const parsed = parsePrescription(formData);
  const { photo, error: photoError } = await readPhoto(formData.get("photo"));
  const fieldErrors = { ...(parsed.ok ? {} : parsed.fieldErrors) };
  if (photoError) fieldErrors.photo = photoError;
  if (activate && !photo && !photoError) fieldErrors.photo = "Anexe a foto da receita.";
  if (!parsed.ok || Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, error: "Confira os campos destacados.", values };
  }
  const { values: prescription, tag } = parsed.data;
  const supabase = await createClient();

  // Checagem antecipada (o banco também bloqueia): evita enviar foto e gerar tag à toa.
  const consent = await supabase
    .from("consents")
    .select("id")
    .eq("patient_id", prescription.patient_id)
    .eq("status", "consentiu")
    .eq("health_data", true)
    .limit(1);
  if (consent.error) return { ...friendly(consent.error), values };
  if (consent.data.length === 0) {
    return { ...friendly({ message: "consentimento" }), values };
  }

  const id = randomUUID();
  const pharmacyId = member.pharmacy.id;
  let photoPath: string | null = null;
  if (photo) {
    photoPath = `${pharmacyId}/${id}`;
    const upload = await supabase.storage.from(BUCKET).upload(photoPath, photo.bytes, { contentType: photo.type, upsert: false });
    if (upload.error) {
      console.error("createPrescription upload", upload.error.message);
      return { error: "Não foi possível enviar a foto. Tente de novo.", values };
    }
  }

  let tagId: string | null = tag.kind === "existente" ? tag.id : null;
  if (tag.kind === "nova" && activate) {
    const created = await supabase
      .from("tags")
      .insert({ pharmacy_id: pharmacyId, medication_id: prescription.medication_id })
      .select("id")
      .single();
    if (created.error) return { ...friendly(created.error), values };
    tagId = created.data.id;
  }

  const inserted = await supabase.from("prescriptions").insert({
    ...prescription,
    id,
    pharmacy_id: pharmacyId,
    tag_id: tagId,
    photo_path: photoPath,
    status: activate ? "ativa" : "rascunho",
  });
  if (inserted.error) return { ...friendly(inserted.error), values };

  redirect(activate && tag.kind === "nova" && tagId ? `/tags?id=${tagId}&nova=1` : `/receitas?salva=${activate ? "ativa" : "rascunho"}`);
}
