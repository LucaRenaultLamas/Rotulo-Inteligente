import { writeFileSync } from "node:fs";
import { tokens } from "../src/tokens.ts";
import { contrastRatio, requiredRatio, type ContrastUse } from "../src/contrast.ts";

const { color: c, font } = tokens;
const px = (size: string): number => Number.parseFloat(size);
const text = (size: string, weight: string): ContrastUse => ({ kind: "text", sizePx: px(size), weight: Number(weight) });
const { regular, semibold, bold } = font.weight;
const s = font.size;

type Pair = { where: string; node: string; fg: string; bg: string; use: ContrastUse };

/** Pares de cor realmente usados nas telas web (texto e bordas de controles). */
const pairs: Pair[] = [
  { where: "Texto principal no cartão", node: "2:104", fg: c.text.primary, bg: c.surface.card, use: text(s.md, regular) },
  { where: "Texto secundário no cartão", node: "2:72", fg: c.text.secondary, bg: c.surface.card, use: text(s.sm, regular) },
  { where: "Texto secundário no fundo da página", node: "—", fg: c.text.secondary, bg: c.surface.page, use: text(s.sm, regular) },
  { where: "Rótulo de campo", node: "2:18", fg: c.text.label, bg: c.surface.card, use: text(s.sm, semibold) },
  { where: "Placeholder do input", node: "3:40", fg: c.text.placeholder, bg: c.surface.card, use: text(s.base, regular) },
  { where: "Texto do botão primário", node: "2:33", fg: c.text.onPrimary, bg: c.primary, use: text(s.base, semibold) },
  { where: "Link / título de seção", node: "2:31", fg: c.primary, bg: c.surface.card, use: text(s.sm, bold) },
  { where: "Código da tag na linha selecionada", node: "4:168", fg: c.primary, bg: c.surface.rowSelected, use: text(s.md, semibold) },
  { where: "Código da tag na área tracejada", node: "4:94", fg: c.primary, bg: c.surface.dropzone, use: text(s["2xl"], bold) },
  { where: "Item do menu", node: "2:47", fg: c.text.onSidebar, bg: c.surface.sidebar, use: text(s.base, regular) },
  { where: "Item ativo do menu", node: "2:45", fg: c.text.onPrimary, bg: c.surface.sidebarActive, use: text(s.base, semibold) },
  { where: "CNPJ no rodapé do menu", node: "2:59", fg: c.text.onSidebarMuted, bg: c.surface.sidebar, use: text(s.sm, regular) },
  { where: "Rodapé do login (LGPD)", node: "2:11", fg: c.text.onSidebarSubtle, bg: c.surface.sidebar, use: text(s.sm, regular) },
  { where: "Letra da marca", node: "2:6", fg: c.surface.sidebar, bg: c.brandMark, use: text("18.8px", bold) },
  { where: "Etiqueta sucesso (Ativa, Da receita)", node: "4:199", fg: c.status.success.fg, bg: c.status.success.bg, use: text(s.xs, semibold) },
  { where: "Etiqueta atenção (Gravada)", node: "4:187", fg: c.status.warning.fg, bg: c.status.warning.bg, use: text(s.xs, semibold) },
  { where: "Etiqueta perigo (Pendente)", node: "2:129", fg: c.status.danger.fg, bg: c.status.danger.bg, use: text(s.xs, semibold) },
  { where: "Etiqueta info (Gerada)", node: "4:175", fg: c.status.info.fg, bg: c.status.info.bg, use: text(s.xs, semibold) },
  { where: "Etiqueta neutra (Posologia padrão)", node: "2:139", fg: c.status.neutral.fg, bg: c.status.neutral.bg, use: text(s.xs, semibold) },
  { where: "Variação positiva no cartão (+32)", node: "2:74", fg: c.status.success.fg, bg: c.surface.card, use: text(s.sm, regular) },
  { where: "Aviso informativo", node: "2:153", fg: c.notice.info.fg, bg: c.notice.info.bg, use: text(s.md, regular) },
  { where: "Aviso de atenção", node: "4:89", fg: c.notice.warning.fg, bg: c.notice.warning.bg, use: text(s.md, regular) },
  { where: "Avatar (iniciais)", node: "2:67", fg: c.avatar.fg, bg: c.avatar.bg, use: text(s.md, bold) },
  { where: "Número do passo pendente", node: "4:333", fg: c.text.secondary, bg: c.surface.card, use: text(s["2xs"], bold) },
  { where: "Borda do input", node: "2:19", fg: c.border.input, bg: c.surface.card, use: { kind: "ui" } },
  { where: "Borda do botão secundário", node: "2:146", fg: c.border.default, bg: c.surface.card, use: { kind: "ui" } },
  { where: "Caixa de seleção desmarcada", node: "3:247", fg: c.border.control, bg: c.surface.card, use: { kind: "ui" } },
  { where: "Caixa de seleção marcada", node: "2:27", fg: c.primary, bg: c.surface.card, use: { kind: "ui" } },
];

const describeUse = (use: ContrastUse): string => (use.kind === "ui" ? "componente" : `texto ${use.sizePx}px/${use.weight}`);

const rows = pairs.map((p) => {
  const ratio = contrastRatio(p.fg, p.bg);
  const min = requiredRatio(p.use);
  return { ...p, ratio, min, pass: ratio >= min };
});
const failures = rows.filter((r) => !r.pass);

const table = rows
  .map((r) => `| ${r.pass ? "ok" : "**FALHA**"} | ${r.where} | \`${r.node}\` | \`${r.fg}\` / \`${r.bg}\` | ${describeUse(r.use)} | ${r.ratio.toFixed(2)} | ${r.min} |`)
  .join("\n");

const report = `# Relatório de contraste — WCAG 2.2 AA

Gerado por \`pnpm --filter @rotulo/tokens report:contrast\`. Não editar à mão.

**${rows.length - failures.length} de ${rows.length} pares passam. ${failures.length} falham.**

Critérios: texto normal 4,5:1; texto grande (≥ 24px, ou ≥ 18,66px em negrito) 3:1; borda de componente 3:1 (1.4.11).

| Resultado | Onde | Node | Cores (frente / fundo) | Uso | Razão | Mínimo |
|---|---|---|---|---|---|---|
${table}
`;

writeFileSync(new URL("../CONTRAST.md", import.meta.url), report);
console.info(`${failures.length} par(es) abaixo do AA:`);
for (const f of failures) console.info(`- ${f.where}: ${f.ratio.toFixed(2)} (mínimo ${f.min})`);
