import { describe, expect, test } from "vitest";
import { parseMedication } from "./medication";

const VALID = {
  name: " Vitamina D3 ",
  active_ingredient: "Colecalciferol",
  concentration: "50.000 UI",
  form: "Cápsula",
  anvisa_registry: "",
  default_dose: "1 cápsula",
  frequency: "semana:1",
  duration: "8 semanas",
  leaflet_summary: "Tomar após refeição.",
};

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("parseMedication", () => {
  test("maps the form to database columns, trimming and nulling empty optionals", () => {
    expect(parseMedication(form(VALID))).toEqual({
      ok: true,
      data: {
        name: "Vitamina D3",
        active_ingredient: "Colecalciferol",
        concentration: "50.000 UI",
        form: "Cápsula",
        anvisa_registry: null,
        default_dose: "1 cápsula",
        default_frequency_period: "semana",
        default_frequency_times: 1,
        default_duration_value: 8,
        default_duration_unit: "semanas",
        leaflet_summary: "Tomar após refeição.",
      },
    });
  });

  test("empty duration means continuous use", () => {
    const result = parseMedication(form({ ...VALID, duration: "" }));
    expect(result.ok && [result.data.default_duration_value, result.data.default_duration_unit]).toEqual([null, null]);
  });

  test("reports every invalid field in pt-BR", () => {
    const result = parseMedication(form({ ...VALID, name: " ", form: "", default_dose: "", frequency: "x", duration: "8" }));
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        name: "Informe o nome.",
        form: "Escolha a forma.",
        default_dose: "Informe a dose.",
        frequency: "Escolha a frequência.",
        duration: "Use um número e dias, semanas ou meses (ex.: 8 semanas). Deixe vazio para uso contínuo.",
      },
    });
  });

  test("limits the leaflet summary to 4000 characters", () => {
    const result = parseMedication(form({ ...VALID, leaflet_summary: "a".repeat(4001) }));
    expect(result).toEqual({ ok: false, fieldErrors: { leaflet_summary: "Use no máximo 4000 caracteres." } });
  });
});
