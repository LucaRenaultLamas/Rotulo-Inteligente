import Link from "next/link";
import styles from "./FilterTabs.module.css";

export type FilterTab = { label: string; href: string; active: boolean };

/** Filtros da lista de tags (Figma 4:141). */
export function FilterTabs({ label, tabs }: { label: string; tabs: FilterTab[] }) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`${styles.tab} ${tab.active ? styles.active : ""}`}
          aria-current={tab.active ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
