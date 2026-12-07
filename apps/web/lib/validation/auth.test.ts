import { describe, expect, test } from "vitest";
import { parseLogin } from "./auth";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("parseLogin", () => {
  test("accepts e-mail and password, trimming and lowercasing the e-mail", () => {
    const result = parseLogin(form({ email: " Marina@FormulaViva.test ", password: "x", remember: "on" }));
    expect(result).toEqual({ ok: true, data: { email: "marina@formulaviva.test", password: "x", remember: true } });
  });

  test("remember is false when the checkbox is unchecked", () => {
    const result = parseLogin(form({ email: "a@b.co", password: "x" }));
    expect(result.ok && result.data.remember).toBe(false);
  });

  test("rejects invalid e-mail with a friendly message", () => {
    const result = parseLogin(form({ email: "marina", password: "x" }));
    expect(result).toEqual({ ok: false, fieldErrors: { email: "Informe um e-mail válido." } });
  });

  test("rejects empty password", () => {
    const result = parseLogin(form({ email: "a@b.co", password: "" }));
    expect(result).toEqual({ ok: false, fieldErrors: { password: "Informe a senha." } });
  });
});
