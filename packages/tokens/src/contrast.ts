const HEX = /^#([0-9a-f]{6})$/i;

/** Texto grande pela WCAG: >= 24px, ou >= 18.66px (14pt) em negrito. */
const LARGE_TEXT_PX = 24;
const LARGE_BOLD_TEXT_PX = 18.66;
const BOLD_WEIGHT = 700;
const AA_NORMAL = 4.5;
const AA_LARGE_OR_UI = 3;

export type ContrastUse = { kind: "text"; sizePx: number; weight: number } | { kind: "ui" };

function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const match = HEX.exec(hex);
  if (!match) throw new Error(`Cor inválida (esperado hex #rrggbb): ${hex}`);
  const value = match[1];
  const [r, g, b] = [0, 2, 4].map((i) => channelLuminance(parseInt(value.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores hex (1 a 21). */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** Razão mínima exigida pelo nível AA (WCAG 2.2: 1.4.3 texto, 1.4.11 componentes). */
export function requiredRatio(use: ContrastUse): number {
  if (use.kind === "ui") return AA_LARGE_OR_UI;
  const isLarge = use.sizePx >= LARGE_TEXT_PX || (use.weight >= BOLD_WEIGHT && use.sizePx >= LARGE_BOLD_TEXT_PX);
  return isLarge ? AA_LARGE_OR_UI : AA_NORMAL;
}
