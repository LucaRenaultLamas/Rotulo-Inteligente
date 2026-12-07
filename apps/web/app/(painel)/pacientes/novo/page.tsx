import type { Metadata } from "next";
import { PageFrame } from "@/components/painel/PageFrame";
import { NewPatientForm } from "../NewPatientForm";

export const metadata: Metadata = { title: "Novo paciente" };

export default function NovoPacientePage() {
  return (
    <PageFrame crumb="Pacientes › Novo" title="Novo paciente">
      <NewPatientForm />
    </PageFrame>
  );
}
