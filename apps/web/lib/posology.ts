import type { Enums } from "@rotulo/db";

export type Period = Enums<"dosage_period">;
export type DurationUnit = Enums<"duration_unit">;
export type Frequency = { period: Period; times: number };
export type Duration = { value: number; unit: DurationUnit };

const MAX_TIMES = 12;
const MAX_DURATION = 999;
const OPTIONS_PER_DAY = 6;
const OPTIONS_PER_WEEK = 7;

/** Valor do <select> de frequência: "dia:2". */
export function encodeFrequency({ period, times }: Frequency): string {
  return `${period}:${times}`;
}

export function decodeFrequency(value: string): Frequency | null {
  const match = /^(dia|semana):(\d{1,2})$/.exec(value);
  if (!match) return null;
  const times = Number(match[2]);
  return times >= 1 && times <= MAX_TIMES ? { period: match[1] as Period, times } : null;
}

export function formatFrequency({ period, times }: Frequency): string {
  return `${times}x ${period === "dia" ? "ao dia" : "por semana"}`;
}

const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

export const FREQUENCY_OPTIONS = [
  ...range(OPTIONS_PER_DAY).map((times) => ({ period: "dia" as const, times })),
  ...range(OPTIONS_PER_WEEK).map((times) => ({ period: "semana" as const, times })),
].map((frequency) => ({ value: encodeFrequency(frequency), label: formatFrequency(frequency) }));

const UNIT_WORDS: Record<string, DurationUnit> = {
  dia: "dias",
  dias: "dias",
  semana: "semanas",
  semanas: "semanas",
  mes: "meses",
  "mês": "meses",
  meses: "meses",
};

/** "8 semanas" → { value: 8, unit: "semanas" }; vazio → null (uso contínuo). */
export function parseDuration(input: string): { ok: true; value: Duration | null } | { ok: false } {
  const text = input.trim().toLowerCase();
  if (!text) return { ok: true, value: null };
  const match = /^(\d{1,4})\s+(\S+)$/.exec(text);
  const unit = match ? UNIT_WORDS[match[2]] : undefined;
  const value = match ? Number(match[1]) : 0;
  if (!unit || value < 1 || value > MAX_DURATION) return { ok: false };
  return { ok: true, value: { value, unit } };
}

const SINGULAR: Record<DurationUnit, string> = { dias: "dia", semanas: "semana", meses: "mês" };

export function formatDuration(duration: Duration | null): string {
  if (!duration) return "";
  return `${duration.value} ${duration.value === 1 ? SINGULAR[duration.unit] : duration.unit}`;
}

/** "1 cápsula por semana", "1 ml 2x ao dia". */
export function formatPosology(dose: string, frequency: Frequency): string {
  if (frequency.times === 1) return `${dose} ${frequency.period === "dia" ? "ao dia" : "por semana"}`;
  return `${dose} ${formatFrequency(frequency)}`;
}
