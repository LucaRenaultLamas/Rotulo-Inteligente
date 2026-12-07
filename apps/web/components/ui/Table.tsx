import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Table.module.css";

/** Tabela (Figma 2:92). Colunas por <th>; larguras via style quando o Figma fixa. */
export function Table({ caption, head, children }: { caption: string; head: ReactNode; children: ReactNode }) {
  return (
    <table className={styles.table}>
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr>{head}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

export function Row({ selected, ...rest }: { selected?: boolean } & ComponentProps<"tr">) {
  return <tr className={selected ? styles.selected : undefined} aria-selected={selected || undefined} {...rest} />;
}

/** Célula com linha principal em negrito e linha secundária menor (Figma 3:54). */
export function TwoLine({ primary, secondary }: { primary: ReactNode; secondary?: ReactNode }) {
  return (
    <>
      <span className={styles.primary}>{primary}</span>
      {secondary && <span className={styles.secondary}>{secondary}</span>}
    </>
  );
}

export function TableLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={[styles.link, className].filter(Boolean).join(" ")} {...props} />;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className={styles.empty}>
        {children}
      </td>
    </tr>
  );
}
