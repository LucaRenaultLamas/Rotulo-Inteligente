import { z } from "zod";
import { decodeFrequency, parseDuration } from "@/lib/posology";
import { parseWith, text, type ParseResult } from "./result";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DURATION_MESSAGE = "Use um número e dias, semanas ou meses (ex.: 12 semanas). Deixe vazio para uso contínuo.";

const isDate = (value: string) => DATE.test(value) && !Number.isNaN(Date.parse(value));
const guid = (message: string) => z.string().refine((value) => z.guid().safeParse(value).success, message);
const required = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Use no máximo ${max} caracteres.`);

export type TagChoice = { kind: "nova" } | { kind: "nenhuma" } | { kind: "existente"; id: string };

const schema = z
  .object({
    patient_id: guid("Escolha o paciente."),
    prescriber_name: required(200, "Informe o prescritor."),
    prescriber_crm: required(30, "Informe o CRM."),
    issued_at: z.string().refine(isDate, "Informe a data da receita."),
    valid_until: z
      .string()
      .refine((value) => !value || isDate(value), "Informe uma data válida ou deixe em branco.")
      .transform((value) => value || null),
    medication_id: guid("Escolha o medicamento."),
    dose: required(100, "Informe a dose."),
    frequency: z.string().transform((value, ctx) => {
      const frequency = decodeFrequency(value);
      if (!frequency) ctx.addIssue({ code: "custom", message: "Escolha a frequência." });
      return frequency ?? { period: "dia" as const, times: 1 };
    }),
    weekdays: z.array(z.string()).transform((days) =>
      [...new Set(days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b),
    ),
    times: z.array(z.string()).transform((times) => [...new Set(times.filter((time) => TIME.test(time)))].sort()),
    duration: z.string().transform((value, ctx) => {
      const parsed = parseDuration(value);
      if (!parsed.ok) ctx.addIssue({ code: "custom", message: DURATION_MESSAGE });
      return parsed.ok ? parsed.value : null;
    }),
    instructions: z
      .string()
      .trim()
      .max(2000, "Use no máximo 2000 caracteres.")
      .transform((value) => value || null),
    tag: z.string().transform((value, ctx): TagChoice => {
      if (value === "nova" || value === "nenhuma") return { kind: value };
      if (z.guid().safeParse(value).success) return { kind: "existente", id: value };
      ctx.addIssue({ code: "custom", message: "Escolha a tag." });
      return { kind: "nenhuma" };
    }),
  })
  .superRefine((input, ctx) => {
    if (input.valid_until && input.valid_until < input.issued_at) {
      ctx.addIssue({ code: "custom", path: ["valid_until"], message: "A validade não pode ser antes da data da receita." });
    }
    const { period, times } = input.frequency;
    if (period === "semana") {
      if (input.weekdays.length !== times) {
        ctx.addIssue({ code: "custom", path: ["weekdays"], message: times === 1 ? "Escolha o dia da semana." : `Escolha ${times} dias da semana.` });
      }
      if (input.times.length !== 1) ctx.addIssue({ code: "custom", path: ["times"], message: "Informe o horário." });
    } else if (input.times.length !== times) {
      ctx.addIssue({ code: "custom", path: ["times"], message: times === 1 ? "Informe o horário." : `Informe ${times} horários.` });
    }
  })
  .transform(({ frequency, weekdays, times, duration, tag, ...rest }) => ({
    values: {
      patient_id: rest.patient_id,
      medication_id: rest.medication_id,
      prescriber_name: rest.prescriber_name,
      prescriber_crm: rest.prescriber_crm,
      issued_at: rest.issued_at,
      valid_until: rest.valid_until,
      dose: rest.dose,
      frequency_period: frequency.period,
      frequency_times: frequency.times,
      weekdays: frequency.period === "semana" ? weekdays : null,
      schedule_times: times,
      duration_value: duration?.value ?? null,
      duration_unit: duration?.unit ?? null,
      instructions: rest.instructions,
    },
    tag,
  }));

export type PrescriptionInput = z.infer<typeof schema>;

const TEXT_FIELDS = [
  "patient_id", "prescriber_name", "prescriber_crm", "issued_at", "valid_until",
  "medication_id", "dose", "frequency", "duration", "instructions", "tag",
] as const;

export function parsePrescription(formData: FormData): ParseResult<PrescriptionInput> {
  const strings = (key: string) => formData.getAll(key).filter((value): value is string => typeof value === "string");
  return parseWith(schema, {
    ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, text(formData, field)])),
    weekdays: strings("weekdays"),
    times: strings("times"),
  });
}
