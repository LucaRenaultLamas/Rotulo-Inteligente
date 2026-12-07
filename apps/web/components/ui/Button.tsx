import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary";

type StyleProps = {
  variant?: Variant;
  /** 48px (botão "Entrar"); o padrão é 42px. */
  large?: boolean;
  /** Ocupa a largura toda. */
  block?: boolean;
  /** Texto alinhado à esquerda (atalhos da tela Início). */
  alignStart?: boolean;
};

function classes({ variant = "primary", large, block, alignStart }: StyleProps, extra?: string): string {
  return [
    styles.button,
    styles[variant],
    large && styles.large,
    block && styles.block,
    alignStart && styles.start,
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Botão (Figma: Botão / primário e secundário, 2:32 e 2:146). */
export function Button({ variant, large, block, alignStart, className, type = "button", ...rest }: StyleProps & ComponentProps<"button">) {
  return <button type={type} className={classes({ variant, large, block, alignStart }, className)} {...rest} />;
}

/** Link com aparência de botão. */
export function ButtonLink({ variant, large, block, alignStart, className, ...rest }: StyleProps & ComponentProps<typeof Link>) {
  return <Link className={classes({ variant, large, block, alignStart }, className)} {...rest} />;
}
