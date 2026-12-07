import type { ReactNode } from "react";
import styles from "./Steps.module.css";

/** Passo a passo numerado (Figma 4:323). Os `done` primeiros passos ficam preenchidos. */
export function Steps({ items, done = 0 }: { items: ReactNode[]; done?: number }) {
  return (
    <ol className={styles.steps}>
      {items.map((item, index) => (
        <li key={index} className={`${styles.step} ${index < done ? styles.done : ""}`}>
          <span className={styles.number} aria-hidden="true">
            {index + 1}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}
