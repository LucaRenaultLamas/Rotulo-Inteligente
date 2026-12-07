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

export const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

const FIRST_DOSE_HOUR = 8;
const LAST_DOSE_HOUR = 20;
const DAYS_PER_UNIT: Record<DurationUnit, number> = { dias: 1, semanas: 7, meses: 30 };

const pad = (value: number) => String(value).padStart(2, "0");

/** Horários sugeridos, espalhados entre 8h e 20h. */
export function defaultTimes(count: number): string[] {
  if (count <= 1) return [`${pad(FIRST_DOSE_HOUR)}:00`];
  const step = ((LAST_DOSE_HOUR - FIRST_DOSE_HOUR) * 60) / (count - 1);
  return range(count).map((n) => {
    const minutes = Math.round(FIRST_DOSE_HOUR * 60 + (n - 1) * step);
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  });
}

export type Posology = { dose: string; frequency: Frequency; duration: Duration | null };

const normalizeDose = (dose: string) => dose.trim().replace(/\s+/g, " ").toLowerCase();

/** Valores padrão do medicamento nos pontos em que a receita difere (para o aviso). */
export function differencesFromDefault(prescribed: Posology, standard: Posology): string[] {
  const differences: string[] = [];
  if (normalizeDose(prescribed.dose) !== normalizeDose(standard.dose)) differences.push(standard.dose);
  if (encodeFrequency(prescribed.frequency) !== encodeFrequency(standard.frequency)) {
    differences.push(formatFrequency(standard.frequency));
  }
  const sameDuration =
    prescribed.duration?.value === standard.duration?.value && prescribed.duration?.unit === standard.duration?.unit;
  if (!sameDuration) differences.push(standard.duration ? formatDuration(standard.duration) : "uso contínuo");
  return differences;
}

/** "9h", "20h30" */
function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return minutes ? `${hours}h${pad(minutes)}` : `${hours}h`;
}

/** "a", "a e b", "a, b e c" */
function joinList(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

function doseCount(frequency: Frequency, duration: Duration): { count: number; approximate: boolean } {
  const days = duration.value * DAYS_PER_UNIT[duration.unit];
  if (frequency.period === "dia") return { count: frequency.times * days, approximate: duration.unit === "meses" };
  return { count: frequency.times * Math.round(days / 7), approximate: days % 7 !== 0 };
}

export type ReminderPlan = {
  patientName: string;
  frequency: Frequency;
  weekdays: number[];
  times: string[];
  duration: Duration | null;
};

/** Frase do resumo (Figma 4:2): "Ana recebe 1 lembrete por semana, domingo às 9h, por 12 semanas (12 doses)." */
export function summarizeReminders(plan: ReminderPlan): string {
  const firstName = plan.patientName.trim().split(/\s+/)[0] || "O paciente";
  const { times: count, period } = plan.frequency;
  const reminders = `${count} ${count === 1 ? "lembrete" : "lembretes"} por ${period}`;
  const when =
    period === "dia"
      ? `às ${joinList(plan.times.map(formatTime))}`
      : `${joinList(plan.weekdays.map((day) => WEEKDAYS[day]))} às ${formatTime(plan.times[0] ?? "08:00")}`;
  let span = "em uso contínuo";
  if (plan.duration) {
    const doses = doseCount(plan.frequency, plan.duration);
    span = `por ${formatDuration(plan.duration)} (${doses.approximate ? "cerca de " : ""}${doses.count} doses)`;
  }
  return `${firstName} recebe ${reminders}, ${when}, ${span}.`;
}
