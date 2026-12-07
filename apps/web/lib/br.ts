const COUNTRY = "55";
const MOBILE_LENGTH = 11; // DDD + 9 dígitos
const LOCAL_LENGTHS = [8, 9]; // número sem DDD

export type MobileResult = { ok: true; value: string } | { ok: false; reason: "sem-ddd" | "invalido" };

/** Celular brasileiro em qualquer máscara → E.164 (+5531998765432). */
export function normalizeMobile(input: string): MobileResult {
  if (/[a-z]/i.test(input)) return { ok: false, reason: "invalido" };
  let digits = input.replace(/\D/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith(COUNTRY)) digits = digits.slice(2);
  if (digits.length === 12 && digits.startsWith("0")) digits = digits.slice(1);
  if (LOCAL_LENGTHS.includes(digits.length)) return { ok: false, reason: "sem-ddd" };
  const valid = digits.length === MOBILE_LENGTH && /^[1-9]{2}9\d{8}$/.test(digits);
  return valid ? { ok: true, value: `+${COUNTRY}${digits}` } : { ok: false, reason: "invalido" };
}

export function normalizeCpf(input: string): string {
  return input.replace(/\D/g, "");
}

function checkDigit(digits: number[], weightStart: number): number {
  const total = digits.reduce((sum, digit, index) => sum + digit * (weightStart - index), 0);
  return ((total * 10) % 11) % 10;
}

/** Mesmo algoritmo de private.is_valid_cpf no banco. */
export function isValidCpf(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digits = [...cpf].map(Number);
  return checkDigit(digits.slice(0, 9), 10) === digits[9] && checkDigit(digits.slice(0, 10), 11) === digits[10];
}
