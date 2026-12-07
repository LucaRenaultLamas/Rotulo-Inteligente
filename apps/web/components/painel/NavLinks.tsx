"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Sidebar.module.css";

const ITEMS = [
  { href: "/", label: "Início" },
  { href: "/medicamentos", label: "Medicamentos" },
  { href: "/pacientes", label: "Pacientes" },
  { href: "/receitas", label: "Receitas" },
  { href: "/tags", label: "Tags NFC" },
] as const;

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Itens do menu. Sem `pathname` (fallback do prerender), nenhum fica ativo. */
function Items({ pathname }: { pathname: string | null }) {
  return (
    <ul className={styles.nav}>
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link href={item.href} className={`${styles.item} ${active ? styles.active : ""}`} aria-current={active ? "page" : undefined}>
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
  );
}

export function NavLinks() {
  return <Items pathname={usePathname()} />;
}

export function NavLinksFallback() {
  return <Items pathname={null} />;
}
