import type { ReactNode } from "react";
import styles from "./Topbar.module.css";

/** Topo da página (Figma 2:61): trilha, título e usuário à direita. */
export function Topbar({ crumb, title, user }: { crumb: string; title: ReactNode; user: ReactNode }) {
  return (
    <header className={styles.topbar}>
      <div className={styles.titles}>
        <p className={styles.crumb}>{crumb}</p>
        <h1 className={styles.title}>{title}</h1>
      </div>
      {user}
    </header>
  );
}
