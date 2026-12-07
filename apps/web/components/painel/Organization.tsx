import { getCurrentMember, ROLE_LABEL } from "@/lib/auth";
import { formatCnpj, initials } from "@/lib/format";
import { signOut } from "@/app/login/actions";
import styles from "./Organization.module.css";

/** Rodapé do menu lateral: farmácia logada (Figma 2:57). */
export async function OrganizationFooter() {
  const { pharmacy } = await getCurrentMember();
  return (
    <>
      <p className={styles.name}>{pharmacy.name}</p>
      <p className={styles.detail}>Manipulação · CNPJ {formatCnpj(pharmacy.cnpj)}</p>
    </>
  );
}

/** Usuário no topo da página (Figma 2:65), com a ação de sair. */
export async function CurrentUser() {
  const member = await getCurrentMember();
  return (
    <div className={styles.user}>
      <span className={styles.avatar} aria-hidden="true">
        {initials(member.name)}
      </span>
      <span>
        {member.name} · {ROLE_LABEL[member.role]}
      </span>
      <form action={signOut}>
        <button type="submit" className={styles.logout}>
          Sair
        </button>
      </form>
    </div>
  );
}
