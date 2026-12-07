import { describe, expect, test } from "vitest";
import { parsePrescription } from "./prescription";

const PATIENT = "aaaaaaaa-0000-0000-0000-0000000000c1";
const MEDICATION = "aaaaaaaa-0000-0000-0000-0000000000d1";

function form(entries: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    for (const item of [value].flat()) data.append(key, item);
  }
  return data;
}

const WEEKLY = {
  patient_id: PATIENT,
  prescriber_name: " Dr. Carlos Mendes ",
  prescriber_crm: "CRM-MG 45.210",
  issued_at: "2026-12-02",
  valid_until: "2027-06-02",
  medication_id: MEDICATION,
  dose: "1 cápsula",
  frequency: "semana:1",
  weekdays: "0",
  times: "09:00",
  duration: "12 semanas",
  instructions: "Tomar após o café da manhã.",
  tag: "nova",
};

describe("parsePrescription", () => {
  test("weekly prescription maps to database columns", () => {
    expect(parsePrescription(form(WEEKLY))).toEqual({
      ok: true,
      data: {
        values: {
          patient_id: PATIENT,
          medication_id: MEDICATION,
          prescriber_name: "Dr. Carlos Mendes",
          prescriber_crm: "CRM-MG 45.210",
          issued_at: "2026-12-02",
          valid_until: "2027-06-02",
          dose: "1 cápsula",
          frequency_period: "semana",
          frequency_times: 1,
          weekdays: [0],
          schedule_times: ["09:00"],
          duration_value: 12,
          duration_unit: "semanas",
          instructions: "Tomar após o café da manhã.",
        },
        tag: { kind: "nova" },
      },
    });
  });

  test("daily prescription has no weekdays and one time per dose", () => {
    const result = parsePrescription(form({ ...WEEKLY, frequency: "dia:2", weekdays: [], times: ["20:00", "08:00"], tag: "nenhuma" }));
    expect(result.ok && result.data.values).toMatchObject({ weekdays: null, schedule_times: ["08:00", "20:00"] });
    expect(result.ok && result.data.tag).toEqual({ kind: "nenhuma" });
  });

  test("existing tag", () => {
    const tag = "aaaaaaaa-0000-0000-0000-0000000000e1";
    const result = parsePrescription(form({ ...WEEKLY, tag }));
    expect(result.ok && result.data.tag).toEqual({ kind: "existente", id: tag });
  });

  test("schedule must match the frequency", () => {
    expect(parsePrescription(form({ ...WEEKLY, frequency: "semana:2" }))).toEqual({
      ok: false,
      fieldErrors: { weekdays: "Escolha 2 dias da semana." },
    });
    expect(parsePrescription(form({ ...WEEKLY, frequency: "dia:2", weekdays: [], times: ["08:00"] }))).toEqual({
      ok: false,
      fieldErrors: { times: "Informe 2 horários." },
    });
  });

  test("friendly errors for required fields and dates", () => {
    const result = parsePrescription(
      form({ ...WEEKLY, patient_id: "", prescriber_name: "", prescriber_crm: "", medication_id: "", issued_at: "2026-12-02", valid_until: "2026-12-01" }),
    );
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        patient_id: "Escolha o paciente.",
        prescriber_name: "Informe o prescritor.",
        prescriber_crm: "Informe o CRM.",
        medication_id: "Escolha o medicamento.",
        valid_until: "A validade não pode ser antes da data da receita.",
      },
    });
    expect(parsePrescription(form({ ...WEEKLY, valid_until: "2026-12-01" }))).toEqual({
      ok: false,
      fieldErrors: { valid_until: "A validade não pode ser antes da data da receita." },
    });
  });
});
