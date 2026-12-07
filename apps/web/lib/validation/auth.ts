import { z } from "zod";
import { checked, parseWith, text, type ParseResult } from "./result";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Informe um e-mail válido.")),
  password: z.string().min(1, "Informe a senha."),
  remember: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export function parseLogin(formData: FormData): ParseResult<LoginInput> {
  return parseWith(loginSchema, {
    email: text(formData, "email"),
    password: text(formData, "password"),
    remember: checked(formData, "remember"),
  });
}
