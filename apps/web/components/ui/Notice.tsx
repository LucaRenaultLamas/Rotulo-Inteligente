import type { ReactNode } from "react";
import styles from "./Notice.module.css";

/** Aviso em bloco (Figma 2:152 info, 4:88 atenção). `danger` mostra erros de envio. */
export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "danger"; children: ReactNode }) {
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={tone === "danger" ? "alert" : "note"}>
      {children}
    </div>
  );
}
