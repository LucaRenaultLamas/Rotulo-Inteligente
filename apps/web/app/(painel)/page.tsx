import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/painel/PageFrame";
import { Badge, ButtonLink, Card, CardHeader, EmptyRow, Notice, Row, Table, TableLink, type BadgeTone } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { getDashboard, type PendingKind } from "@/lib/data/dashboard";
import { greeting } from "@/lib/format";
import layout from "./painel.module.css";
import styles from "./inicio.module.css";

export const metadata: Metadata = { title: "Início" };

const PENDING_BADGE: Record<PendingKind, { tone: BadgeTone; label: string }> = {
  gravar: { tone: "warning", label: "Gravar" },
  vencendo: { tone: "warning", label: "Vencendo" },
  consentimento: { tone: "danger", label: "Pendente" },
  "sem-receita": { tone: "neutral", label: "Posologia padrão" },
};

async function Greeting() {
  const { name } = await getCurrentMember();
  return (
    <>
      {greeting(new Date())}, {name.split(" ")[0]}
    </>
  );
}

function Stat({ label, value, note, positive }: { label: string; value: string; note: string; positive?: boolean }) {
  return (
    <Card className={styles.stat}>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statValue}>{value}</p>
      <p className={positive ? styles.statDelta : styles.statMuted}>{note}</p>
    </Card>
  );
}

async function Dashboard() {
  const data = await getDashboard();
  return (
    <>
      <div className={styles.stats}>
        <Stat label="Tags ativas" value={String(data.activeTags)} note={`+${data.activeTagsThisMonth} este mês`} positive />
        <Stat label="Receitas ativas" value={String(data.activePrescriptions)} note={`+${data.prescriptionsThisMonth} este mês`} positive />
        {/* Dependem do app do paciente (Marco 3). */}
        <Stat label="Pacientes com app" value="—" note="disponível com o app" />
        <Stat label="Adesão média às doses" value="—" note="disponível com o app" />
      </div>
      <div className={layout.columns}>
        <Card className={layout.grow}>
          <CardHeader title="Pendências" aside={<span className={styles.count}>{data.pending.length} itens</span>} />
          <Table
            caption="Pendências"
            head={
              <>
                <th>Item</th>
                <th>Paciente / produto</th>
                <th style={{ width: 150 }}>Status</th>
                <th style={{ width: 80 }}>
                  <span className="visually-hidden">Ação</span>
                </th>
              </>
            }
          >
            {data.pending.length === 0 && <EmptyRow colSpan={4}>Nada pendente.</EmptyRow>}
            {data.pending.map((p) => (
              <Row key={p.key}>
                <td>{p.item}</td>
                <td>{p.subject}</td>
                <td>
                  <Badge tone={PENDING_BADGE[p.kind].tone}>{PENDING_BADGE[p.kind].label}</Badge>
                </td>
                <td>
                  <TableLink href={p.href}>Abrir</TableLink>
                </td>
              </Row>
            ))}
          </Table>
        </Card>
        <Card className={styles.shortcuts}>
          <CardHeader title="Atalhos" />
          <ButtonLink href="/receitas/nova" block alignStart>
            + Nova receita
          </ButtonLink>
          <ButtonLink href="/medicamentos?novo=1" variant="secondary" block alignStart>
            + Novo medicamento
          </ButtonLink>
          <ButtonLink href="/pacientes/novo" variant="secondary" block alignStart>
            + Novo paciente
          </ButtonLink>
          <ButtonLink href="/tags" variant="secondary" block alignStart>
            Gerar tags
          </ButtonLink>
          <Notice>Dica: grave a tag com o iPhone no app NFC Tools e confirme a gravação aqui para ativar o rótulo.</Notice>
        </Card>
      </div>
    </>
  );
}

/** Web 02 · Início (Figma 2:37). */
export default function InicioPage() {
  return (
    <PageFrame
      crumb="Painel"
      title={
        <Suspense fallback="Início">
          <Greeting />
        </Suspense>
      }
    >
      <Dashboard />
    </PageFrame>
  );
}
