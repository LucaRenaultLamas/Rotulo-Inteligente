import type { Metadata } from "next";
import { PageFrame } from "@/components/painel/PageFrame";
import { Badge, ButtonLink, Card, EmptyRow, Notice, Row, Table, TableLink, TwoLine } from "@/components/ui";
import { formatTagCode } from "@rotulo/db";
import { listPrescriptions } from "@/lib/data/prescriptions";
import { formatDate } from "@/lib/format";
import styles from "./receitas.module.css";

export const metadata: Metadata = { title: "Receitas" };

type Search = Promise<{ salva?: string }>;

const SAVED: Record<string, string> = { ativa: "Receita salva e ativa.", rascunho: "Rascunho da receita salvo." };

// Lista provisória: a tela ainda não foi desenhada no Figma (usa o componente Tabela).
async function Prescriptions({ searchParams }: { searchParams: Search }) {
  const [{ salva }, prescriptions] = await Promise.all([searchParams, listPrescriptions()]);
  return (
    <>
      {salva && SAVED[salva] && <Notice>{SAVED[salva]}</Notice>}
      <Card flush>
        <div className={styles.toolbar}>
          <ButtonLink href="/receitas/nova">+ Nova receita</ButtonLink>
        </div>
        <Table
          caption="Receitas"
          head={
            <>
              <th>Paciente</th>
              <th>Medicamento</th>
              <th>Prescritor</th>
              <th style={{ width: 120 }}>Validade</th>
              <th style={{ width: 160 }}>Tag</th>
              <th style={{ width: 110 }}>Status</th>
            </>
          }
        >
          {prescriptions.length === 0 && <EmptyRow colSpan={6}>Nenhuma receita cadastrada ainda.</EmptyRow>}
          {prescriptions.map((p) => (
            <Row key={p.id}>
              <td>
                <TwoLine
                  primary={p.patients ? <TableLink href={`/pacientes/${p.patients.id}`}>{p.patients.full_name}</TableLink> : "—"}
                  secondary={`Receita de ${formatDate(p.issued_at)}`}
                />
              </td>
              <td>{p.medications?.name ?? "—"}</td>
              <td>{p.prescriber_name}</td>
              <td>{p.valid_until ? formatDate(p.valid_until) : "—"}</td>
              <td>{p.tags ? <TableLink href={`/tags?id=${p.tags.id}`}>{formatTagCode(p.tags.code)}</TableLink> : "Sem tag"}</td>
              <td>
                <Badge tone={p.status === "ativa" ? "success" : "neutral"}>{p.status === "ativa" ? "Ativa" : "Rascunho"}</Badge>
              </td>
            </Row>
          ))}
        </Table>
      </Card>
    </>
  );
}

export default function ReceitasPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageFrame crumb="Atendimento" title="Receitas">
      <Prescriptions searchParams={searchParams} />
    </PageFrame>
  );
}
