import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/ui";
import { NavLinks, NavLinksFallback } from "./NavLinks";
import styles from "./Sidebar.module.css";

/** Menu lateral (Figma 2:38). `footer` recebe a organização (dinâmica). */
export function Sidebar({ footer }: { footer: ReactNode }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <Logo />
      </div>
      <nav aria-label="Menu principal">
        <Suspense fallback={<NavLinksFallback />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className={styles.footer}>{footer}</div>
    </aside>
  );
}
