import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo, Notice } from "@/components/ui";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  "sem-farmacia": "Seu usuário não está vinculado a nenhuma farmácia. Fale com o suporte.",
};

async function LoginError({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const message = erro ? ERRORS[erro] : undefined;
  return message ? <Notice tone="danger">{message}</Notice> : null;
}

/** Web 01 · Login (Figma 2:2). */
export default function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  return (
    <div className={styles.page}>
      <section className={styles.presentation}>
        <Logo size="lg" />
        <div className={styles.message}>
          <p className={styles.headline}>O rótulo que lembra o paciente de tomar o remédio.</p>
          <p className={styles.lead}>
            Cadastre medicamentos e receitas, grave a tag NFC e cole no frasco. O paciente encosta o celular e recebe os
            lembretes.
          </p>
        </div>
        <p className={styles.legal}>Dados hospedados no Brasil · LGPD</p>
      </section>
      <main className={styles.panel}>
        <div>
          <Suspense fallback={null}>
            <LoginError searchParams={searchParams} />
          </Suspense>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
