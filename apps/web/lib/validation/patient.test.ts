import { describe, expect, test } from "vitest";
import { parsePatient } from "./patient";

const VALID = {
  full_name: " Ana Ribeiro Lopes ",
  birth_date: "1951-03-12",
  phone: "(31) 99876-5432",
  email: "",
  cpf: "529.982.247-25",
  caregiver_name: "Paulo Ribeiro (filho)",
  caregiver_phone: "(31) 98765-1234",
  health_data: "on",
};

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

const TODAY = new Date("2026-12-07T12:00:00Z");

describe("parsePatient", () => {
  test("normalizes phones, CPF and empty optionals", () => {
    expect(parsePatient(form(VALID), TODAY)).toEqual({
      ok: true,
      data: {
        full_name: "Ana Ribeiro Lopes",
        birth_date: "1951-03-12",
        phone: "+5531998765432",
        email: null,
        cpf: "52998224725",
        caregiver_name: "Paulo Ribeiro (filho)",
        caregiver_phone: "+5531987651234",
        health_data: true,
        caregiver_sharing: false,
      },
    });
  });

  test("minimal patient: only name, birth date and phone", () => {
    const result = parsePatient(
      form({ full_name: "José", birth_date: "1948-07-01", phone: "31991112222" }),
      TODAY,
    );
    expect(result.ok && result.data).toMatchObject({ cpf: null, caregiver_name: null, caregiver_phone: null, health_data: false });
  });

  test("friendly errors", () => {
    const result = parsePatient(
      form({ full_name: "", birth_date: "2027-01-01", phone: "98765-4321", email: "ana@", cpf: "123" }),
      TODAY,
    );
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        full_name: "Informe o nome completo.",
        birth_date: "Informe uma data de nascimento válida.",
        phone: "Inclua o DDD, ex.: (31) 99876-5432.",
        email: "Informe um e-mail válido ou deixe em branco.",
        cpf: "CPF inválido. Confira os números ou deixe em branco.",
      },
    });
  });

  test("caregiver phone needs a caregiver name", () => {
    const result = parsePatient(form({ ...VALID, caregiver_name: "" }), TODAY);
    expect(result).toEqual({ ok: false, fieldErrors: { caregiver_name: "Informe o nome do cuidador." } });
  });

  test("sharing with caregiver needs the caregiver phone", () => {
    const result = parsePatient(form({ ...VALID, caregiver_phone: "", caregiver_sharing: "on" }), TODAY);
    expect(result).toEqual({
      ok: false,
      fieldErrors: { caregiver_phone: "Para compartilhar avisos, informe o celular do cuidador." },
    });
  });
});
