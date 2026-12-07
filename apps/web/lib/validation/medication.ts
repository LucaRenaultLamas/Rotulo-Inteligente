import { z } from "zod";
import type { TablesInsert } from "@rotulo/db";
import { decodeFrequency, parseDuration } from "@/lib/posology";
import { parseWith, text, type ParseResult } from "./result";

const MAX_SUMMARY = 4000;
const DURATION_MESSAGE = "Use um número e dias, semanas ou meses (ex.: 8 semanas). Deixe vazio para uso contínuo.";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .transform((value) => value || null);

const required = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Use no máximo ${max} caracteres.`);

const medicationSchema = z
  .object({
    name: required(200, "Informe o nome."),
    active_ingredient: optional(200),
    concentration: optional(100),
    form: required(100, "Escolha a forma."),
    anvisa_registry: optional(50),
    default_dose: required(100, "Informe a dose."),
    frequency: z.string().transform((value, ctx) => {
      const frequency = decodeFrequency(value);
      if (!frequency) ctx.addIssue({ code: "custom", message: "Escolha a frequência." });
      return frequency ?? { period: "dia" as const, times: 1 };
    }),
    duration: z.string().transform((value, ctx) => {
      const parsed = parseDuration(value);
      if (!parsed.ok) ctx.addIssue({ code: "custom", message: DURATION_MESSAGE });
      return parsed.ok ? parsed.value : null;
    }),
    leaflet_summary: optional(MAX_SUMMARY),
  })
  .transform(({ frequency, duration, ...rest }) => ({
    ...rest,
    default_frequency_period: frequency.period,
    default_frequency_times: frequency.times,
    default_duration_value: duration?.value ?? null,
    default_duration_unit: duration?.unit ?? null,
  }));

export type MedicationInput = Omit<TablesInsert<"medications">, "pharmacy_id" | "id" | "status">;

const FIELDS = [
  "name", "active_ingredient", "concentration", "form", "anvisa_registry",
  "default_dose", "frequency", "duration", "leaflet_summary",
] as const;

export function parseMedication(formData: FormData): ParseResult<MedicationInput> {
  const input = Object.fromEntries(FIELDS.map((field) => [field, text(formData, field)]));
  return parseWith(medicationSchema, input);
}
