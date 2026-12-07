"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import styles from "./Sidebar.module.css";

const ITEMS = [
  { href: "/", label: "Início" },
  { href: "/medicamentos", label: "Medicamentos" },
  { href: "/pacientes", label: "Pacientes" },
  { href: "/receitas", label: "Receitas" },
  { href: "/tags", label: "Tags NFC" },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu lateral (Figma 2:38). `footer` recebe a organização (dinâmica). */
export function Sidebar({ footer }: { footer: ReactNode }) {
  const pathname = usePathname();
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <Logo />
      </div>
      <nav aria-label="Menu principal">
        <ul className={styles.nav}>
          {ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`${styles.item} ${active ? styles.active : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            {/* No Figma, mas fora do Marco 1. */}
            <span className={`${styles.item} ${styles.soon}`} aria-disabled="true" title="Disponível em breve">
              Configurações
            </span>
          </li>
        </ul>
      </nav>
      <div className={styles.footer}>{footer}</div>
    </aside>
  );
}
