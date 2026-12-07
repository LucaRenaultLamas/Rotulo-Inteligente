import { useId, type ComponentProps, type ReactNode } from "react";
import styles from "./Field.module.css";

type FieldShellProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Esconde o rótulo visualmente (ex.: busca), mantendo-o para leitores de tela. */
  hideLabel?: boolean;
  children: (control: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
};

function FieldShell({ label, hint, error, hideLabel, children }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : styles.label}>
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

type Common = { label: string; hint?: ReactNode; error?: string; hideLabel?: boolean };

/** Campo / Input (Figma 2:17). */
export function TextField({ label, hint, error, hideLabel, ...input }: Common & ComponentProps<"input">) {
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <input id={id} className={styles.control} aria-describedby={describedBy} aria-invalid={invalid} {...input} />
      )}
    </FieldShell>
  );
}

/** Campo com lista de opções ("1x por semana ▾", Figma 4:74). */
export function SelectField({ label, hint, error, hideLabel, children, ...select }: Common & ComponentProps<"select">) {
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <select id={id} className={styles.control} aria-describedby={describedBy} aria-invalid={invalid} {...select}>
          {children}
        </select>
      )}
    </FieldShell>
  );
}

/** Campo de texto longo (Instruções ao paciente, Figma 4:86). */
export function TextAreaField({ label, hint, error, hideLabel, ...textarea }: Common & ComponentProps<"textarea">) {
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <textarea id={id} className={styles.control} aria-describedby={describedBy} aria-invalid={invalid} {...textarea} />
      )}
    </FieldShell>
  );
}

/** Linha de campos lado a lado (gap 12). */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
