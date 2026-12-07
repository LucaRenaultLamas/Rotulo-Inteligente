import "server-only";
import { z } from "zod";
import type { Enums } from "@rotulo/db";
import { createClient } from "@/lib/supabase/server";

export type TagStatus = Enums<"tag_status">;

const COLUMNS =
  "id, code, status, lot, expires_on, last_read_at, written_at, medications(name, concentration, form), prescriptions(patients(full_name))";

type Row = {
  id: string;
  code: string;
  status: TagStatus;
  lot: string | null;
  expires_on: string | null;
  last_read_at: string | null;
  written_at: string | null;
  medications: { name: string; concentration: string | null; form: string } | null;
  prescriptions: { patients: { full_name: string } | null }[];
};

function shape(row: Row) {
  const { prescriptions, ...tag } = row;
  return { ...tag, patientName: prescriptions[0]?.patients?.full_name ?? null };
}

export async function listTags() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select(COLUMNS).order("created_at", { ascending: false });
  if (error) throw new Error(`Falha ao listar tags: ${error.message}`);
  const tags = (data as Row[]).map(shape);
  const counts = { todas: tags.length, gerada: 0, gravada: 0, ativa: 0, desativada: 0 };
  for (const tag of tags) counts[tag.status] += 1;
  return { tags, counts, now: new Date().toISOString() };
}

export type TagItem = ReturnType<typeof shape>;

export async function getTag(id: string) {
  if (!z.guid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Falha ao carregar a tag: ${error.message}`);
  return data ? shape(data as Row) : null;
}

export async function listPublishedMedications() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").select("id, name, concentration").eq("status", "publicado").order("name");
  if (error) throw new Error(`Falha ao listar medicamentos: ${error.message}`);
  return data;
}
