import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { normalizeTagCode } from "@rotulo/db";
import { Logo } from "@/components/ui";
import { createAnonClient } from "@/lib/supabase/anon";
import styles from "../tag.module.css";

export const metadata: Metadata = { title: "Rótulo inteligente", robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

/**
 * Leitura da tag pelo celular. Registra a leitura (gravada → ativa) sem revelar
 * se o código existe. Página provisória até o app do paciente (Marco 3).
 */
async function TagRead({ params }: Props) {
  await connection();
  const { code } = await params;
  let decoded: string;
  try {
    decoded = decodeURIComponent(code);
  } catch {
    decoded = "";
  }
  const canonical = normalizeTagCode(decoded);
  if (!canonical) {
    return <p className={styles.text}>Este link de rótulo não é válido. Confira com a sua farmácia.</p>;
  }
  const { error } = await createAnonClient().rpc("register_tag_read", { tag_code: canonical });
  if (error) console.error("register_tag_read", error.code, error.message);
  return (
    <>
      <h1 className={styles.title}>Seu rótulo inteligente</h1>
      <p className={styles.text}>
        Em breve, aqui você verá como tomar o seu remédio e poderá receber lembretes no celular. Por enquanto, siga a
        orientação da sua farmácia.
      </p>
    </>
  );
}

export default function TagPage(props: Props) {
  return (
    <main className={styles.page}>
      <div className={styles.brand}>
        <Logo size="lg" />
      </div>
      <Suspense fallback={<p className={styles.text}>Carregando…</p>}>
        <TagRead {...props} />
      </Suspense>
    </main>
  );
}
