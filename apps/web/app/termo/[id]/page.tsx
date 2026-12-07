import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { CONSENT_ITEMS } from "@/lib/consent";
import { getPatient, getTerm } from "@/lib/data/patients";
import { formatCnpj, formatDate } from "@/lib/format";
import { PrintButton } from "./PrintButton";
import styles from "../termo.module.css";

export const metadata: Metadata = { title: "Termo de consentimento" };

type Props = { params: Promise<{ id: string }> };

async function Term({ params }: Props) {
  const { id } = await params;
  const [member, patient] = await Promise.all([getCurrentMember(), getPatient(id)]);
  if (!patient?.consent) notFound();
  const term = await getTerm(patient.consent.term_version);
  if (!term) notFound();

  return (
    <>
      <div className={styles.toolbar}>
        <ButtonLink href={`/pacientes/${patient.id}`} variant="secondary">
          Voltar
        </ButtonLink>
        <PrintButton />
      </div>
      <h1 className={styles.title}>Termo de consentimento para tratamento de dados de saúde</h1>
      <p className={styles.meta}>
        {member.pharmacy.name} · CNPJ {formatCnpj(member.pharmacy.cnpj)} · versão do termo {term.version}
      </p>
      <p className={styles.body}>{term.body}</p>
      <p>
        Paciente: <strong>{patient.full_name}</strong> · nascimento {formatDate(patient.birth_date)}
        {patient.caregiver_name && <> · cuidador: {patient.caregiver_name}</>}
      </p>
      <p className={styles.meta}>Marque o que autoriza:</p>
      <ul className={styles.items}>
        <li>
          <span className={styles.box} aria-hidden="true" />
          {CONSENT_ITEMS.health_data}
        </li>
        <li>
          <span className={styles.box} aria-hidden="true" />
          {CONSENT_ITEMS.caregiver_sharing}
        </li>
      </ul>
      <div className={styles.signature}>
        <p className={styles.line}>Assinatura do paciente ou responsável</p>
        <p className={styles.line}>Data</p>
      </div>
    </>
  );
}

/** Termo impresso para assinatura no balcão (consentimento pelo método "impresso"). */
export default function TermoPage(props: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={<p>Carregando…</p>}>
        <Term {...props} />
      </Suspense>
    </main>
  );
}
