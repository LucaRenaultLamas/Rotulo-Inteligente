import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageFrame } from "@/components/painel/PageFrame";
import { Notice } from "@/components/ui";
import { getPatient } from "@/lib/data/patients";
import { ConsentCard } from "../ConsentCard";
import { EditPatientForm } from "../EditPatientForm";
import styles from "../pacientes.module.css";

export const metadata: Metadata = { title: "Paciente" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> };

async function PatientDetail({ params, searchParams }: Props) {
  const [{ id }, { salvo }] = await Promise.all([params, searchParams]);
  const patient = await getPatient(id);
  if (!patient) notFound();
  return (
    <>
      {salvo && <Notice>Paciente cadastrado. Agora imprima o termo e confirme a assinatura.</Notice>}
      <div className={styles.form}>
        <EditPatientForm patient={patient} />
        <ConsentCard patientId={patient.id} consent={patient.consent} hasCaregiverPhone={Boolean(patient.caregiver_phone)} />
      </div>
    </>
  );
}

export default function PacientePage(props: Props) {
  return (
    <PageFrame crumb="Pacientes › Ficha" title="Ficha do paciente">
      <PatientDetail {...props} />
    </PageFrame>
  );
}
