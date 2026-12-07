"use client";

import { useActionState, useState } from "react";
import { Button, Checkbox, Notice, TextField } from "@/components/ui";
import type { FormState } from "@/lib/validation/result";
import { signIn } from "./actions";
import styles from "./login.module.css";

const SUPPORT_MESSAGE = "No piloto, o acesso e a troca de senha são feitos pelo suporte do RotuloInteligente.";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  const [showSupport, setShowSupport] = useState(false);

  return (
    <form action={action} className={styles.form} noValidate>
      <div className={styles.heading}>
        <h1 className={styles.title}>Entrar no painel</h1>
        <p className={styles.subtitle}>Acesso para farmácias e indústria</p>
      </div>
      {state.error && <Notice tone="danger">{state.error}</Notice>}
      <TextField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <div className={styles.row}>
        <Checkbox name="remember" defaultChecked={state.values ? state.values.remember === "on" : true}>
          Manter conectado
        </Checkbox>
        <button type="button" className={styles.link} onClick={() => setShowSupport(true)}>
          Esqueci a senha
        </button>
      </div>
      <Button type="submit" large block disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
      <p className={styles.footer}>
        Ainda não é cliente?{" "}
        <button type="button" className={styles.link} onClick={() => setShowSupport(true)}>
          Fale com a gente
        </button>
      </p>
      {showSupport && <Notice>{SUPPORT_MESSAGE}</Notice>}
    </form>
  );
}
