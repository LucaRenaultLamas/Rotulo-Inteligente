import { z } from "zod";
import { isValidCpf, normalizeCpf, normalizeMobile } from "@/lib/br";
import { checked, parseWith, text, type ParseResult } from "./result";

const MIN_BIRTH_DATE = "1900-01-01";
const PHONE_MESSAGES = {
  "sem-ddd": "Inclua o DDD, ex.: (31) 99876-5432.",
  invalido: "Informe um celular com DDD, ex.: (31) 99876-5432.",
} as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres.`)
    .transform((value) => value || null);

function mobile(required: boolean) {
  return z.string().transform((value, ctx) => {
    if (!value.trim()) {
      if (required) ctx.addIssue({ code: "custom", message: "Informe o celular." });
      return null;
    }
    const result = normalizeMobile(value);
    if (!result.ok) ctx.addIssue({ code: "custom", message: PHONE_MESSAGES[result.reason] });
    return result.ok ? result.value : null;
  });
}

function patientSchema(today: string) {
  return z
    .object({
      full_name: z.string().trim().min(1, "Informe o nome completo.").max(200, "Use no máximo 200 caracteres."),
      birth_date: z
        .string()
        .refine(
          (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && value >= MIN_BIRTH_DATE && value <= today,
          "Informe uma data de nascimento válida.",
        ),
      phone: mobile(true),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => !value || z.email().max(254).safeParse(value).success, "Informe um e-mail válido ou deixe em branco.")
        .transform((value) => value || null),
      cpf: z
        .string()
        .transform(normalizeCpf)
        .refine((value) => !value || isValidCpf(value), "CPF inválido. Confira os números ou deixe em branco.")
        .transform((value) => value || null),
      caregiver_name: optionalText(200),
      caregiver_phone: mobile(false),
      health_data: z.boolean(),
      caregiver_sharing: z.boolean(),
    })
    .superRefine((patient, ctx) => {
      if (patient.caregiver_phone && !patient.caregiver_name) {
        ctx.addIssue({ code: "custom", path: ["caregiver_name"], message: "Informe o nome do cuidador." });
      }
      if (patient.caregiver_sharing && !patient.caregiver_phone) {
        ctx.addIssue({
          code: "custom",
          path: ["caregiver_phone"],
          message: "Para compartilhar avisos, informe o celular do cuidador.",
        });
      }
    })
    .transform(({ phone, ...rest }) => ({ ...rest, phone: phone as string }));
}

export type PatientInput = z.infer<ReturnType<typeof patientSchema>>;

const TEXT_FIELDS = ["full_name", "birth_date", "phone", "email", "cpf", "caregiver_name", "caregiver_phone"] as const;

export function parsePatient(formData: FormData, now = new Date()): ParseResult<PatientInput> {
  const input = {
    ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, text(formData, field)])),
    health_data: checked(formData, "health_data"),
    caregiver_sharing: checked(formData, "caregiver_sharing"),
  };
  return parseWith(patientSchema(now.toISOString().slice(0, 10)), input);
}
