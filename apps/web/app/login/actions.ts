"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { REMEMBER_COOKIE } from "@/lib/supabase/session-cookies";
import { parseLogin } from "@/lib/validation/auth";
import { formValues, type FormState } from "@/lib/validation/result";

export async function signIn(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseLogin(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: formValues(formData) };

  const { email, password, remember } = parsed.data;
  const store = await cookies();
  const previous = store.get(REMEMBER_COOKIE)?.value;
  // Precisa existir antes do login: o cliente decide o tempo de vida dos cookies da sessão.
  store.set(REMEMBER_COOKIE, remember ? "1" : "0", { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (previous === undefined) store.delete(REMEMBER_COOKIE);
    else store.set(REMEMBER_COOKIE, previous, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
    // Mensagem única: não revela se o e-mail existe.
    return { error: "E-mail ou senha incorretos.", values: formValues(formData) };
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
