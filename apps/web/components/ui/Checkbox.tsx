import type { ComponentProps, ReactNode } from "react";
import styles from "./Checkbox.module.css";

/** Caixa de seleção com texto (Figma 3:241 marcada, 3:246 desmarcada). */
export function Checkbox({ children, ...input }: { children: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className={styles.option}>
      <input type="checkbox" className={styles.input} {...input} />
      <span>{children}</span>
    </label>
  );
}
