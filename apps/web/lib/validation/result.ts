import type { z } from "zod";

export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors };

/** Estado devolvido pelas Server Actions de formulário. */
export type FormState = {
  error?: string;
  fieldErrors?: FieldErrors;
  success?: string;
  /** Valores enviados: o React 19 limpa o formulário após a ação; voltam como defaultValue. */
  values?: Record<string, string>;
};

/** Valores de texto enviados, exceto senhas. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$") && !/password/i.test(key)) values[key] = value;
  }
  return values;
}

/** Primeira mensagem de cada campo (nome do campo = primeiro item do caminho). */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}

export function parseWith<T>(schema: z.ZodType<T>, input: unknown): ParseResult<T> {
  const result = schema.safeParse(input);
  return result.success ? { ok: true, data: result.data } : { ok: false, fieldErrors: toFieldErrors(result.error) };
}

/** Texto do formulário, ou "" quando ausente. */
export function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Caixa de seleção marcada? */
export function checked(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}
