import type { Metadata } from "next";
import { PageFrame } from "@/components/painel/PageFrame";
import { ButtonLink, Card, EmptyRow, Row, Table, TableLink, TextField, TwoLine } from "@/components/ui";
import { getMedication, listMedications } from "@/lib/data/medications";
import { formatPosology } from "@/lib/posology";
import layout from "../painel.module.css";
import { MedicationEditor } from "./MedicationEditor";
import styles from "./medicamentos.module.css";

export const metadata: Metadata = { title: "Medicamentos" };

type Search = Promise<{ q?: string; id?: string; novo?: string; salvo?: string }>;

async function Medications({ searchParams }: { searchParams: Search }) {
  const { q = "", id, novo, salvo } = await searchParams;
  const [medications, selected] = await Promise.all([listMedications(q), id ? getMedication(id) : null]);
  const query = q ? `&q=${encodeURIComponent(q)}` : "";

  return (
    <div className={layout.columns}>
      <Card flush className={styles.list}>
        <div className={styles.toolbar}>
          <form className={styles.search} role="search">
            <TextField label="Buscar medicamento" hideLabel name="q" type="search" defaultValue={q} placeholder="Buscar por nome ou princípio ativo" />
          </form>
          <ButtonLink href="/medicamentos?novo=1">+ Novo medicamento</ButtonLink>
        </div>
        <Table
          caption="Medicamentos"
          head={
            <>
              <th>Medicamento</th>
              <th style={{ width: 120 }}>Forma</th>
              <th style={{ width: 160 }}>Posologia padrão</th>
              <th style={{ width: 60 }}>Tags</th>
            </>
          }
        >
          {medications.length === 0 && (
            <EmptyRow colSpan={4}>{q ? "Nenhum medicamento encontrado." : "Nenhum medicamento cadastrado ainda."}</EmptyRow>
          )}
          {medications.map((m) => (
            <Row key={m.id} selected={m.id === selected?.id}>
              <td>
                <TwoLine
                  primary={<TableLink href={`/medicamentos?id=${m.id}${query}`}>{m.name}</TableLink>}
                  secondary={[m.active_ingredient, m.concentration].filter(Boolean).join(" ")}
                />
              </td>
              <td>{m.form}</td>
              <td>{formatPosology(m.default_dose, { period: m.default_frequency_period, times: m.default_frequency_times })}</td>
              <td>{m.tagCount}</td>
            </Row>
          ))}
        </Table>
      </Card>
      {selected || novo ? (
        <MedicationEditor key={selected?.id ?? "novo"} medication={selected} saved={Boolean(salvo)} />
      ) : (
        <Card className={`${styles.editor} ${styles.empty}`}>
          <p>Escolha um medicamento na lista para editar, ou cadastre um novo.</p>
        </Card>
      )}
    </div>
  );
}

/** Web 03 · Medicamentos (Figma 3:2). */
export default function MedicamentosPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageFrame crumb="Cadastros" title="Medicamentos">
      <Medications searchParams={searchParams} />
    </PageFrame>
  );
}
