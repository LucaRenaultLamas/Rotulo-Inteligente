import type { ComponentProps, ReactNode } from "react";
import styles from "./Card.module.css";

/** Cartão (Figma 2:71). `flush` remove o padding (cartões com tabela). */
export function Card({ flush, className, ...rest }: { flush?: boolean } & ComponentProps<"section">) {
  return <section className={[styles.card, flush && styles.flush, className].filter(Boolean).join(" ")} {...rest} />;
}

/** Título do cartão com conteúdo à direita (ex.: etiqueta de status). */
export function CardHeader({ title, aside, titleId }: { title: ReactNode; aside?: ReactNode; titleId?: string }) {
  return (
    <div className={styles.header}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {aside}
    </div>
  );
}

/** Título de seção em caixa alta (Figma 4:37: "1. Paciente e prescritor"). */
export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h3 id={id} className={styles.section}>
      {children}
    </h3>
  );
}

/** Linha de botões alinhados à direita (Cancelar / Salvar). */
export function CardActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
