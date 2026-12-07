import { describe, expect, test } from "vitest";
import {
  decodeFrequency, encodeFrequency, formatDuration, formatFrequency, formatPosology, FREQUENCY_OPTIONS, parseDuration,
} from "./posology";

describe("frequency encoding", () => {
  test("round-trips period and times", () => {
    expect(decodeFrequency(encodeFrequency({ period: "semana", times: 2 }))).toEqual({ period: "semana", times: 2 });
  });
  test.each(["", "mes:1", "dia:0", "dia:13", "dia:x", "dia:1.5"])("rejects %j", (value) => {
    expect(decodeFrequency(value)).toBeNull();
  });
  test("options cover 1-6x per day and 1-7x per week", () => {
    expect(FREQUENCY_OPTIONS).toHaveLength(13);
    expect(FREQUENCY_OPTIONS[0]).toEqual({ value: "dia:1", label: "1x ao dia" });
  });
});

describe("formatFrequency", () => {
  test("once a week", () => expect(formatFrequency({ period: "semana", times: 1 })).toBe("1x por semana"));
  test("twice a day", () => expect(formatFrequency({ period: "dia", times: 2 })).toBe("2x ao dia"));
});

describe("parseDuration", () => {
  test("empty means continuous use", () => expect(parseDuration("  ")).toEqual({ ok: true, value: null }));
  test.each([
    ["8 semanas", { value: 8, unit: "semanas" }],
    ["1 semana", { value: 1, unit: "semanas" }],
    ["30 dias", { value: 30, unit: "dias" }],
    ["1 dia", { value: 1, unit: "dias" }],
    ["3 meses", { value: 3, unit: "meses" }],
    ["1 mês", { value: 1, unit: "meses" }],
    ["1 mes", { value: 1, unit: "meses" }],
    ["  12   Semanas ", { value: 12, unit: "semanas" }],
  ])("parses %j", (input, expected) => expect(parseDuration(input)).toEqual({ ok: true, value: expected }));
  test.each(["8", "semanas", "0 dias", "1000 dias", "2 anos", "-1 dia"])("rejects %j", (input) => {
    expect(parseDuration(input)).toEqual({ ok: false });
  });
});

describe("formatDuration", () => {
  test("plural", () => expect(formatDuration({ value: 8, unit: "semanas" })).toBe("8 semanas"));
  test("singular", () => expect(formatDuration({ value: 1, unit: "meses" })).toBe("1 mês"));
  test("singular days", () => expect(formatDuration({ value: 1, unit: "dias" })).toBe("1 dia"));
  test("null is empty", () => expect(formatDuration(null)).toBe(""));
});

describe("formatPosology", () => {
  test("once per period omits the count", () =>
    expect(formatPosology("1 cápsula", { period: "semana", times: 1 })).toBe("1 cápsula por semana"));
  test("once a day", () => expect(formatPosology("1 cápsula", { period: "dia", times: 1 })).toBe("1 cápsula ao dia"));
  test("several times", () => expect(formatPosology("1 ml", { period: "dia", times: 2 })).toBe("1 ml 2x ao dia"));
});
