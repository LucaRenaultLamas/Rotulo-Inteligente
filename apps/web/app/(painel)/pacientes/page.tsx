import type { Metadata } from "next";
import { PageFrame } from "@/components/painel/PageFrame";
import { Badge, ButtonLink, Card, EmptyRow, Row, Table, TableLink, TextField, TwoLine } from "@/components/ui";
import { CONSENT_BADGE } from "@/lib/consent";
import { listPatients } from "@/lib/data/patients";
import { formatDate, formatPhone } from "@/lib/format";
import styles from "./pacientes.module.css";

export const metadata: Metadata = { title: "Pacientes" };

type Search = Promise<{ q?: string }>;

// Lista provisória: a tela ainda não foi desenhada no Figma (usa o componente Tabela).
async function Patients({ searchParams }: { searchParams: Search }) {
  const { q = "" } = await searchParams;
  const patients = await listPatients(q);
  return (
    <Card flush>
      <div className={styles.toolbar}>
        <form className={styles.search} role="search">
          <TextField label="Buscar paciente" hideLabel name="q" type="search" defaultValue={q} placeholder="Buscar por nome ou celular" />
        </form>
        <ButtonLink href="/pacientes/novo">+ Novo paciente</ButtonLink>
      </div>
      <Table
        caption="Pacientes"
        head={
          <>
            <th>Paciente</th>
            <th style={{ width: 170 }}>Celular</th>
            <th>Cuidador</th>
            <th style={{ width: 170 }}>Consentimento</th>
          </>
        }
      >
        {patients.length === 0 && <EmptyRow colSpan={4}>{q ? "Nenhum paciente encontrado." : "Nenhum paciente cadastrado ainda."}</EmptyRow>}
        {patients.map((p) => {
          const badge = CONSENT_BADGE[p.consentStatus ?? "nenhum"];
          return (
            <Row key={p.id}>
              <td>
                <TwoLine primary={<TableLink href={`/pacientes/${p.id}`}>{p.full_name}</TableLink>} secondary={`Nasc. ${formatDate(p.birth_date)}`} />
              </td>
              <td>{formatPhone(p.phone)}</td>
              <td>{p.caregiver_name ?? "—"}</td>
              <td>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </td>
            </Row>
          );
        })}
      </Table>
    </Card>
  );
}

export default function PacientesPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageFrame crumb="Cadastros" title="Pacientes">
      <Patients searchParams={searchParams} />
    </PageFrame>
  );
}
