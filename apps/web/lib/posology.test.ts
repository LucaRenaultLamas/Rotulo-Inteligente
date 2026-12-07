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

import { defaultTimes, differencesFromDefault, summarizeReminders, WEEKDAYS } from "./posology";

describe("defaultTimes", () => {
  test("once", () => expect(defaultTimes(1)).toEqual(["08:00"]));
  test("twice", () => expect(defaultTimes(2)).toEqual(["08:00", "20:00"]));
  test("three times", () => expect(defaultTimes(3)).toEqual(["08:00", "14:00", "20:00"]));
});

describe("differencesFromDefault", () => {
  const standard = {
    dose: "1 cápsula",
    frequency: { period: "semana" as const, times: 1 },
    duration: { value: 8, unit: "semanas" as const },
  };
  test("same posology → no differences", () => expect(differencesFromDefault(standard, standard)).toEqual([]));
  test("lists the default value of each differing part", () => {
    const prescribed = { ...standard, dose: "2 cápsulas", duration: { value: 12, unit: "semanas" as const } };
    expect(differencesFromDefault(prescribed, standard)).toEqual(["1 cápsula", "8 semanas"]);
  });
  test("frequency and continuous use", () => {
    const prescribed = { ...standard, frequency: { period: "dia" as const, times: 2 }, duration: null };
    expect(differencesFromDefault(prescribed, standard)).toEqual(["1x por semana", "8 semanas"]);
  });
  test("ignores case and spaces in the dose", () =>
    expect(differencesFromDefault({ ...standard, dose: " 1  Cápsula " }, standard)).toEqual([]));
});

describe("summarizeReminders", () => {
  test("weekly (Figma 4:2)", () =>
    expect(
      summarizeReminders({
        patientName: "Ana Ribeiro Lopes",
        frequency: { period: "semana", times: 1 },
        weekdays: [0],
        times: ["09:00"],
        duration: { value: 12, unit: "semanas" },
      }),
    ).toBe("Ana recebe 1 lembrete por semana, domingo às 9h, por 12 semanas (12 doses)."));
  test("daily, twice, in days", () =>
    expect(
      summarizeReminders({
        patientName: "José",
        frequency: { period: "dia", times: 2 },
        weekdays: [],
        times: ["08:00", "20:30"],
        duration: { value: 10, unit: "dias" },
      }),
    ).toBe("José recebe 2 lembretes por dia, às 8h e 20h30, por 10 dias (20 doses)."));
  test("weekly on two days, continuous", () =>
    expect(
      summarizeReminders({
        patientName: "Ana",
        frequency: { period: "semana", times: 2 },
        weekdays: [1, 4],
        times: ["07:00"],
        duration: null,
      }),
    ).toBe("Ana recebe 2 lembretes por semana, segunda e quinta às 7h, em uso contínuo."));
  test("months are approximate", () =>
    expect(
      summarizeReminders({
        patientName: "Ana",
        frequency: { period: "dia", times: 1 },
        weekdays: [],
        times: ["22:00"],
        duration: { value: 3, unit: "meses" },
      }),
    ).toBe("Ana recebe 1 lembrete por dia, às 22h, por 3 meses (cerca de 90 doses)."));
  test("weekday names", () => expect(WEEKDAYS[6]).toBe("sábado"));
});
