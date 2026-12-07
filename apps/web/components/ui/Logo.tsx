import styles from "./Logo.module.css";

/** Logo (Figma 2:4 e 2:40). */
export function Logo({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span className={`${styles.logo} ${styles[size]}`}>
      <span className={styles.mark} aria-hidden="true">
        R
      </span>
      <span className={styles.name}>RotuloInteligente</span>
    </span>
  );
}
