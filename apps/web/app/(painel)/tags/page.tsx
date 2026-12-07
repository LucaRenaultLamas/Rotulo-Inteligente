import type { Metadata } from "next";
import { formatTagCode } from "@rotulo/db";
import { PageFrame } from "@/components/painel/PageFrame";
import {
  Badge, ButtonLink, Card, CardHeader, EmptyRow, FilterTabs, Notice, Row, Steps, Table, TableLink,
} from "@/components/ui";
import { getTag, listPublishedMedications, listTags, type TagItem } from "@/lib/data/tags";
import { TAG_BADGE } from "@/lib/tag-status";
import { formatDate, formatLastRead } from "@/lib/format";
import { qrSvg, tagUrl } from "@/lib/tag-url";
import layout from "../painel.module.css";
import { ConfirmWritten } from "./ConfirmWritten";
import { GenerateTagsForm } from "./GenerateTagsForm";
import styles from "./tags.module.css";

export const metadata: Metadata = { title: "Tags NFC" };


const FILTERS = ["gerada", "gravada", "ativa"] as const;
const FILTER_LABEL = { gerada: "Geradas", gravada: "Gravadas", ativa: "Ativas" } as const;

const STEPS = [
  "No NFC Tools, toque em Gravar › Adicionar registro › URL e cole o link.",
  "Encoste a tag NTAG215/216 no topo do iPhone até confirmar.",
  "Em Outros › Bloquear tag, trave a tag. Isso não tem volta.",
  "Encoste de novo para testar: deve abrir a página do remédio.",
];

type Search = Promise<{ status?: string; id?: string; gerar?: string; geradas?: string }>;

async function WritePanel({ tag }: { tag: TagItem }) {
  const url = tagUrl(tag.code);
  const svg = await qrSvg(url);
  const badge = TAG_BADGE[tag.status];
  const pending = tag.status === "gerada";
  return (
    <Card className={styles.panel} aria-labelledby="gravar-title">
      <CardHeader
        titleId="gravar-title"
        title={
          <>
            {pending ? "Gravar tag " : "Tag "}
            <span className={styles.code}>{formatTagCode(tag.code)}</span>
          </>
        }
        aside={!pending && <Badge tone={badge.tone}>{badge.label}</Badge>}
      />
      <div className={styles.qrRow}>
        <div className={styles.qr} role="img" aria-label={`QR code do link ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className={styles.qrText}>
          Escaneie com o iPhone para copiar o link para o NFC Tools.
          <a className={styles.url} href={url}>
            {url.replace(/^https?:\/\//, "")}
          </a>
        </p>
      </div>
      <dl className={styles.facts}>
        <dt>Medicamento</dt>
        <dd>{[tag.medications?.name, tag.medications?.concentration].filter(Boolean).join(" ") || "—"}</dd>
        <dt>Paciente</dt>
        <dd>{tag.patientName ?? "sem receita (posologia padrão)"}</dd>
        {tag.lot && (
          <>
            <dt>Lote</dt>
            <dd>{tag.lot}</dd>
          </>
        )}
        {tag.expires_on && (
          <>
            <dt>Validade</dt>
            <dd>{formatDate(tag.expires_on)}</dd>
          </>
        )}
      </dl>
      {pending && (
        <>
          <Steps items={STEPS} />
          <Notice tone="warning">Só marque como gravada depois de testar a leitura.</Notice>
        </>
      )}
      <ConfirmWritten tagId={tag.id} canConfirm={pending} />
    </Card>
  );
}

async function Tags({ searchParams }: { searchParams: Search }) {
  const { status, id, gerar, geradas } = await searchParams;
  const filter = FILTERS.find((f) => f === status);
  const [{ tags, counts, now }, selected, medications] = await Promise.all([
    listTags(),
    id ? getTag(id) : null,
    gerar ? listPublishedMedications() : null,
  ]);
  const visible = filter ? tags.filter((t) => t.status === filter) : tags;
  const query = filter ? `status=${filter}&` : "";

  return (
    <>
      {geradas && <Notice>{Number(geradas) === 1 ? "1 tag gerada." : `${Number(geradas)} tags geradas.`} Grave e confirme cada uma.</Notice>}
      <div className={layout.columns}>
        <Card flush className={styles.list}>
          <div className={styles.toolbar}>
            <FilterTabs
              label="Filtrar tags por status"
              tabs={[
                { label: `Todas (${counts.todas})`, href: "/tags", active: !filter },
                ...FILTERS.map((f) => ({ label: `${FILTER_LABEL[f]} (${counts[f]})`, href: `/tags?status=${f}`, active: filter === f })),
              ]}
            />
            <ButtonLink href="/tags?gerar=1">Gerar tags</ButtonLink>
          </div>
          <Table
            caption="Tags NFC"
            head={
              <>
                <th style={{ width: 170 }}>Código</th>
                <th>Medicamento</th>
                <th>Paciente</th>
                <th style={{ width: 110 }}>Status</th>
                <th style={{ width: 130 }}>Última leitura</th>
              </>
            }
          >
            {visible.length === 0 && <EmptyRow colSpan={5}>Nenhuma tag {filter ? "neste filtro" : "gerada ainda"}.</EmptyRow>}
            {visible.map((t) => (
              <Row key={t.id} selected={t.id === selected?.id}>
                <td>
                  <TableLink href={`/tags?${query}id=${t.id}`} className={styles.code}>
                    {formatTagCode(t.code)}
                  </TableLink>
                </td>
                <td>{[t.medications?.name, t.medications?.concentration].filter(Boolean).join(" ")}</td>
                <td>{t.patientName ?? "sem receita"}</td>
                <td>
                  <Badge tone={TAG_BADGE[t.status].tone}>{TAG_BADGE[t.status].label}</Badge>
                </td>
                <td>{formatLastRead(t.last_read_at, new Date(now))}</td>
              </Row>
            ))}
          </Table>
        </Card>
        {medications ? (
          <GenerateTagsForm medications={medications} />
        ) : selected ? (
          <WritePanel tag={selected} />
        ) : (
          <Card className={`${styles.panel} ${styles.empty}`}>
            <p>Escolha uma tag na lista para gravar, ou gere tags novas.</p>
          </Card>
        )}
      </div>
    </>
  );
}

/** Web 06 · Tags NFC (Figma 4:105). */
export default function TagsPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageFrame crumb="Tags" title="Tags NFC">
      <Tags searchParams={searchParams} />
    </PageFrame>
  );
}
