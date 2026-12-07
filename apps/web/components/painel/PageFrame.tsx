import { Suspense, type ReactNode } from "react";
import { Topbar } from "./Topbar";
import { CurrentUser } from "./Organization";
import styles from "@/app/(painel)/painel.module.css";

/**
 * Página do painel: topo + conteúdo. O conteúdo lê dados da sessão,
 * então fica atrás de <Suspense> (exigência do Cache Components).
 */
export function PageFrame({ crumb, title, children }: { crumb: string; title: ReactNode; children: ReactNode }) {
  return (
    <>
      <Topbar
        crumb={crumb}
        title={title}
        user={
          <Suspense fallback={null}>
            <CurrentUser />
          </Suspense>
        }
      />
      <Suspense fallback={<p className={styles.loading}>Carregando…</p>}>
        <div className={styles.content}>{children}</div>
      </Suspense>
    </>
  );
}
