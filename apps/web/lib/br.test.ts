import { describe, expect, test } from "vitest";
import { isValidCpf, normalizeCpf, normalizeMobile } from "./br";

describe("normalizeMobile", () => {
  test.each([
    ["(31) 99876-5432", "+5531998765432"],
    ["31998765432", "+5531998765432"],
    ["+55 31 99876-5432", "+5531998765432"],
    ["55 (31) 9 9876 5432", "+5531998765432"],
    ["031 99876-5432", "+5531998765432"],
  ])("normalizes %j", (input, expected) => expect(normalizeMobile(input)).toEqual({ ok: true, value: expected }));

  test("without area code asks for it", () =>
    expect(normalizeMobile("99876-5432")).toEqual({ ok: false, reason: "sem-ddd" }));
  test("landline is not a mobile", () =>
    expect(normalizeMobile("(31) 3333-4444")).toEqual({ ok: false, reason: "invalido" }));
  test.each(["", "abc", "(01) 99876-5432", "+1 415 555 0100", "3199876543210"])("rejects %j", (input) =>
    expect(normalizeMobile(input).ok).toBe(false));
});

describe("CPF", () => {
  test("strips mask", () => expect(normalizeCpf("529.982.247-25")).toBe("52998224725"));
  test("valid check digits", () => expect(isValidCpf("52998224725")).toBe(true));
  test("wrong check digit", () => expect(isValidCpf("52998224724")).toBe(false));
  test("repeated digits", () => expect(isValidCpf("11111111111")).toBe(false));
  test("wrong length", () => expect(isValidCpf("5299822472")).toBe(false));
});
