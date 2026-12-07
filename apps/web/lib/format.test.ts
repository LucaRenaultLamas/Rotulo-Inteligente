import { describe, expect, test } from "vitest";
import { formatCnpj, formatDate, formatPhone, greeting, initials } from "./format";

describe("formatCnpj", () => {
  test("formats 14 digits", () => expect(formatCnpj("12345678000190")).toBe("12.345.678/0001-90"));
  test("returns input when it is not 14 digits", () => expect(formatCnpj("123")).toBe("123"));
});

describe("formatPhone", () => {
  test("formats a Brazilian mobile in E.164", () => expect(formatPhone("+5531998765432")).toBe("(31) 99876-5432"));
  test("formats a Brazilian landline", () => expect(formatPhone("+553133334444")).toBe("(31) 3333-4444"));
  test("returns input when it is not +55", () => expect(formatPhone("+14155550100")).toBe("+14155550100"));
});

describe("formatDate", () => {
  test("formats ISO date as dd/mm/aaaa", () => expect(formatDate("2026-12-02")).toBe("02/12/2026"));
});

describe("initials", () => {
  test("uses first and last name", () => expect(initials("Marina Souza")).toBe("MS"));
  test("uses single name", () => expect(initials("marina")).toBe("M"));
  test("ignores extra spaces", () => expect(initials("  Ana  Ribeiro  Lopes ")).toBe("AL"));
});

describe("greeting (America/Sao_Paulo)", () => {
  test("morning", () => expect(greeting(new Date("2026-12-07T11:00:00Z"))).toBe("Bom dia"));
  test("afternoon", () => expect(greeting(new Date("2026-12-07T16:00:00Z"))).toBe("Boa tarde"));
  test("night", () => expect(greeting(new Date("2026-12-07T23:30:00Z"))).toBe("Boa noite"));
  test("after midnight is still night", () => expect(greeting(new Date("2026-12-07T05:00:00Z"))).toBe("Boa noite"));
});

import { formatLastRead } from "./format";

describe("formatLastRead (America/Sao_Paulo)", () => {
  const now = new Date("2026-12-07T15:00:00Z"); // 12:00 em São Paulo
  test("today", () => expect(formatLastRead("2026-12-07T11:12:00Z", now)).toBe("hoje, 08:12"));
  test("yesterday", () => expect(formatLastRead("2026-12-07T00:40:00Z", now)).toBe("ontem, 21:40"));
  test("older", () => expect(formatLastRead("2026-12-03T01:05:00Z", now)).toBe("02/12, 22:05"));
  test("never read", () => expect(formatLastRead(null, now)).toBe("—"));
});

import { ageOn, expiryLabel, monthStartSaoPaulo, toSaoPauloDate } from "./format";

describe("datas no fuso de São Paulo", () => {
  test("23h em SP ainda é o mesmo dia (UTC já virou)", () =>
    expect(toSaoPauloDate(new Date("2026-12-08T02:00:00Z"))).toBe("2026-12-07"));
  test("início do mês às 0h de SP", () =>
    expect(monthStartSaoPaulo(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-01T00:00:00-03:00"));
  test("idade antes e no aniversário", () => {
    expect(ageOn("1951-03-12", "2027-03-11")).toBe(75);
    expect(ageOn("1951-03-12", "2027-03-12")).toBe(76);
  });
  test.each([
    [0, "Receita vence hoje"],
    [1, "Receita vence amanhã"],
    [5, "Receita vence em 5 dias"],
  ])("vencimento em %i dias", (days, label) => expect(expiryLabel(days)).toBe(label));
});
