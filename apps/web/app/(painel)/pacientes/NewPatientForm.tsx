"use client";

import { useActionState } from "react";
import { Badge, Button, ButtonLink, Card, CardActions, CardHeader, Checkbox, Notice, SectionTitle } from "@/components/ui";
import { CONSENT_BADGE, CONSENT_ITEMS } from "@/lib/consent";
import type { FormState } from "@/lib/validation/result";
import { createPatient } from "./actions";
import { PatientFields } from "./PatientFields";
import styles from "./pacientes.module.css";

/** Web 04 · Novo paciente (Figma 3:165). */
export function NewPatientForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createPatient, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className={styles.form} noValidate>
      <Card className={styles.data}>
        <PatientFields errors={errors} values={state.values} />
      </Card>
      <Card className={styles.consent} aria-labelledby="consent-title">
        <CardHeader
          titleId="consent-title"
          title="Consentimento LGPD"
          aside={<Badge tone={CONSENT_BADGE.aguardando.tone}>{CONSENT_BADGE.aguardando.label}</Badge>}
        />
        <Notice>
          A receita é dado de saúde (dado sensível). Precisamos do consentimento do paciente antes de vincular qualquer
          receita.
        </Notice>
        <Checkbox name="health_data" defaultChecked={state.values ? state.values.health_data === "on" : true}>
          {CONSENT_ITEMS.health_data}
        </Checkbox>
        <Checkbox name="caregiver_sharing" defaultChecked={state.values?.caregiver_sharing === "on"}>{CONSENT_ITEMS.caregiver_sharing}</Checkbox>
        <SectionTitle>Como coletar</SectionTitle>
        <Button variant="secondary" block className={styles.option} disabled title="Disponível com o app do paciente">
          Enviar link por WhatsApp (em breve)
        </Button>
        <p className={styles.note}>
          Ao salvar, imprima o termo para assinatura no balcão e confirme a assinatura na ficha do paciente. Fica
          registrado: data, hora, versão do termo e quem coletou.
        </p>
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        <CardActions>
          <ButtonLink href="/pacientes" variant="secondary">
            Cancelar
          </ButtonLink>
          <Button type="submit" disabled={pending}>
            {pending ? "Salvando…" : "Salvar paciente"}
          </Button>
        </CardActions>
      </Card>
    </form>
  );
}
