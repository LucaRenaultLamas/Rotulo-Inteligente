import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatTagCode } from "@rotulo/db";
import { ButtonLink } from "@/components/ui";
import { getTag } from "@/lib/data/tags";
import { formatDate } from "@/lib/format";
import { PrintButton } from "@/app/termo/[id]/PrintButton";
import styles from "../etiqueta.module.css";

export const metadata: Metadata = { title: "Etiqueta da tag" };

type Props = { params: Promise<{ id: string }> };

async function Label({ params }: Props) {
  const { id } = await params;
  const tag = await getTag(id);
  if (!tag) notFound();
  return (
    <>
      <div className={styles.toolbar}>
        <ButtonLink href={`/tags?id=${tag.id}`} variant="secondary">
          Voltar
        </ButtonLink>
        <PrintButton />
      </div>
      <div className={styles.label}>
        <p className={styles.name}>{[tag.medications?.name, tag.medications?.concentration].filter(Boolean).join(" ")}</p>
        <p className={styles.code}>{formatTagCode(tag.code)}</p>
        <p className={styles.meta}>
          {[tag.lot && `Lote ${tag.lot}`, tag.expires_on && `Val. ${formatDate(tag.expires_on)}`].filter(Boolean).join(" · ") ||
            "Encoste o celular na tampa"}
        </p>
      </div>
    </>
  );
}

/** Etiqueta impressa com o código da tag (para identificar o frasco no balcão). */
export default function EtiquetaPage(props: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={<p>Carregando…</p>}>
        <Label {...props} />
      </Suspense>
    </main>
  );
}
