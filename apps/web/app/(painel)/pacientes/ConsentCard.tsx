"use client";

import { useActionState } from "react";
import { Badge, Button, ButtonLink, Card, CardActions, CardHeader, Checkbox, Notice } from "@/components/ui";
import { CONSENT_BADGE, CONSENT_ITEMS } from "@/lib/consent";
import type { Consent } from "@/lib/data/patients";
import type { FormState } from "@/lib/validation/result";
import { confirmConsent, requestConsent, revokeConsent } from "./actions";
import styles from "./pacientes.module.css";

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** Consentimento na ficha do paciente: imprimir termo, confirmar assinatura, revogar. */
export function ConsentCard({ patientId, consent, hasCaregiverPhone }: { patientId: string; consent: Consent | null; hasCaregiverPhone: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(confirmConsent, {});
  const badge = CONSENT_BADGE[consent?.status ?? "nenhum"];

  return (
    <Card className={styles.consent} aria-labelledby="consent-title">
      <CardHeader titleId="consent-title" title="Consentimento LGPD" aside={<Badge tone={badge.tone}>{badge.label}</Badge>} />
      {state.error && <Notice tone="danger">{state.error}</Notice>}
      {state.success && <Notice>{state.success}</Notice>}

      {consent?.status === "aguardando" && (
        <form action={action} className={styles.stack}>
          <Notice>Imprima o termo, colha a assinatura no balcão e marque os itens que o paciente autorizou.</Notice>
          <input type="hidden" name="id" value={consent.id} />
          {hasCaregiverPhone && <input type="hidden" name="has_caregiver_phone" value="1" />}
          <Checkbox name="health_data" defaultChecked={consent.health_data}>
            {CONSENT_ITEMS.health_data}
          </Checkbox>
          <Checkbox name="caregiver_sharing" defaultChecked={consent.caregiver_sharing}>
            {CONSENT_ITEMS.caregiver_sharing}
          </Checkbox>
          <ButtonLink href={`/termo/${patientId}`} variant="secondary" block className={styles.option} target="_blank">
            Imprimir termo para assinatura no balcão
          </ButtonLink>
          <CardActions>
            <Button type="submit" disabled={pending}>
              Confirmar termo assinado
            </Button>
          </CardActions>
        </form>
      )}

      {consent?.status === "consentiu" && (
        <>
          <dl className={styles.facts}>
            <dt>Dados de saúde</dt>
            <dd>{consent.health_data ? "Autorizado" : "Não autorizado"}</dd>
            <dt>Avisos ao cuidador</dt>
            <dd>{consent.caregiver_sharing ? "Autorizado" : "Não autorizado"}</dd>
            <dt>Termo</dt>
            <dd>versão {consent.term_version} · impresso</dd>
            <dt>Assinado em</dt>
            <dd>{consent.granted_at ? dateTime.format(new Date(consent.granted_at)) : "—"}</dd>
          </dl>
          <form action={revokeConsent}>
            <input type="hidden" name="id" value={consent.id} />
            <CardActions>
              <Button type="submit" variant="secondary">
                Registrar revogação
              </Button>
            </CardActions>
          </form>
        </>
      )}

      {(!consent || consent.status === "revogado") && (
        <form action={requestConsent} className={styles.stack}>
          <p className={styles.note}>
            {consent?.revoked_at
              ? `Revogado em ${dateTime.format(new Date(consent.revoked_at))}. Sem consentimento, não é possível vincular receitas.`
              : "Sem consentimento, não é possível vincular receitas."}
          </p>
          <input type="hidden" name="patient_id" value={patientId} />
          <CardActions>
            <Button type="submit">Coletar novo consentimento</Button>
          </CardActions>
        </form>
      )}
    </Card>
  );
}
