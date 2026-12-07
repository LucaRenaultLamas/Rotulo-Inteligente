import { describe, expect, test } from "vitest";
import { parseGenerateTags } from "./tag";

const MEDICATION = "aaaaaaaa-0000-0000-0000-0000000000d1";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("parseGenerateTags", () => {
  test("accepts medication, quantity, lot and expiry", () => {
    expect(parseGenerateTags(form({ medication_id: MEDICATION, quantity: "3", lot: " L-2026-12 ", expires_on: "2027-12-01" }))).toEqual({
      ok: true,
      data: { medication_id: MEDICATION, quantity: 3, lot: "L-2026-12", expires_on: "2027-12-01" },
    });
  });

  test("lot and expiry are optional", () => {
    const result = parseGenerateTags(form({ medication_id: MEDICATION, quantity: "1", lot: "", expires_on: "" }));
    expect(result.ok && result.data).toMatchObject({ lot: null, expires_on: null });
  });

  test.each(["0", "51", "2.5", "abc"])("quantity %j is rejected", (quantity) => {
    expect(parseGenerateTags(form({ medication_id: MEDICATION, quantity, lot: "", expires_on: "" }))).toEqual({
      ok: false,
      fieldErrors: { quantity: "Gere de 1 a 50 tags por vez." },
    });
  });

  test("medication is required", () => {
    expect(parseGenerateTags(form({ medication_id: "", quantity: "1", lot: "", expires_on: "" }))).toEqual({
      ok: false,
      fieldErrors: { medication_id: "Escolha o medicamento." },
    });
  });
});
