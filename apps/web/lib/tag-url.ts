import "server-only";
import QRCode from "qrcode";

/** URL gravada na tag: {TAG_BASE_URL}/t/{código canônico}. */
export function tagUrl(code: string): string {
  const base = process.env.TAG_BASE_URL;
  if (!base) throw new Error("Falta TAG_BASE_URL (URL pública do app). Veja .env.example.");
  return `${base.replace(/\/+$/, "")}/t/${code}`;
}

/** QR em SVG para o iPhone copiar o link no NFC Tools. */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
}
