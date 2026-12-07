import { z } from "zod";
import { parseWith, text, type ParseResult } from "./result";

export const MAX_TAGS_PER_BATCH = 50;

const schema = z.object({
  medication_id: z.string().refine((value) => z.guid().safeParse(value).success, "Escolha o medicamento."),
  quantity: z
    .string()
    .regex(/^\d+$/, "Gere de 1 a 50 tags por vez.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= MAX_TAGS_PER_BATCH, "Gere de 1 a 50 tags por vez."),
  lot: z
    .string()
    .trim()
    .max(50, "Use no máximo 50 caracteres.")
    .transform((value) => value || null),
  expires_on: z
    .string()
    .refine((value) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))), "Informe uma data válida.")
    .transform((value) => value || null),
});

export type GenerateTagsInput = z.infer<typeof schema>;

export function parseGenerateTags(formData: FormData): ParseResult<GenerateTagsInput> {
  return parseWith(schema, {
    medication_id: text(formData, "medication_id"),
    quantity: text(formData, "quantity"),
    lot: text(formData, "lot"),
    expires_on: text(formData, "expires_on"),
  });
}
