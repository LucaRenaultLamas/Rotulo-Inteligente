import type { Metadata } from "next";
import { PageFrame } from "@/components/painel/PageFrame";
import { getPrescriptionFormData } from "@/lib/data/prescriptions";
import { NewPrescriptionForm } from "../NewPrescriptionForm";

export const metadata: Metadata = { title: "Nova receita" };

type Search = Promise<{ paciente?: string }>;

async function Form({ searchParams }: { searchParams: Search }) {
  const [{ paciente }, data] = await Promise.all([searchParams, getPrescriptionFormData()]);
  const initial = data.patients.some((p) => p.id === paciente) ? paciente : undefined;
  return <NewPrescriptionForm data={data} initialPatientId={initial} />;
}

export default function NovaReceitaPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageFrame crumb="Receitas › Nova" title="Nova receita">
      <Form searchParams={searchParams} />
    </PageFrame>
  );
}
