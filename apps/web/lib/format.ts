const TIME_ZONE = "America/Sao_Paulo";
const MORNING_START = 5;
const AFTERNOON_START = 12;
const NIGHT_START = 18;

/** 12345678000190 → 12.345.678/0001-90 */
export function formatCnpj(cnpj: string): string {
  const match = /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/.exec(cnpj);
  return match ? `${match[1]}.${match[2]}.${match[3]}/${match[4]}-${match[5]}` : cnpj;
}

/** +5531998765432 → (31) 99876-5432 */
export function formatPhone(e164: string): string {
  const match = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(e164);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : e164;
}

/** 2026-12-02 → 02/12/2026 (data sem fuso, como vem do Postgres `date`). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

/** Data e hora curtas no fuso de São Paulo: 07/12, 08:12 */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Iniciais do primeiro e do último nome (avatar). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

/** Saudação pelo horário de São Paulo. */
export function greeting(now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  if (hour >= MORNING_START && hour < AFTERNOON_START) return "Bom dia";
  if (hour >= AFTERNOON_START && hour < NIGHT_START) return "Boa tarde";
  return "Boa noite";
}

const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date); // 2026-12-07

/** Última leitura da tag: "hoje, 08:12", "ontem, 21:40" ou "02/12, 22:05". */
export function formatLastRead(iso: string | null, now: Date): string {
  if (!iso) return "—";
  const read = new Date(iso);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(read);
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (dayKey(read) === dayKey(now)) return `hoje, ${time}`;
  if (dayKey(read) === dayKey(yesterday)) return `ontem, ${time}`;
  const day = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, day: "2-digit", month: "2-digit" }).format(read);
  return `${day}, ${time}`;
}

/** Data civil (AAAA-MM-DD) em São Paulo, independente do fuso do servidor. */
export function toSaoPauloDate(date: Date): string {
  return dayKey(date);
}

/** Início do mês corrente em São Paulo (sem horário de verão desde 2019: -03:00). */
export function monthStartSaoPaulo(now: Date): string {
  return `${toSaoPauloDate(now).slice(0, 7)}-01T00:00:00-03:00`;
}

/** Idade completa em `today` (AAAA-MM-DD), comparando só as datas civis. */
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5, 10) < birthDate.slice(5, 10) ? years - 1 : years;
}

export function expiryLabel(days: number): string {
  if (days <= 0) return "Receita vence hoje";
  if (days === 1) return "Receita vence amanhã";
  return `Receita vence em ${days} dias`;
}
