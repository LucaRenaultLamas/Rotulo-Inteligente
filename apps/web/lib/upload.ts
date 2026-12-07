export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type UploadType = "image/jpeg" | "image/png" | "application/pdf";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return bytes.length >= signature.length && signature.every((byte, index) => bytes[index] === byte);
}

/** Tipo real pelo conteúdo (magic bytes), nunca pela extensão ou pelo Content-Type enviado. */
export function detectFileType(bytes: Uint8Array): UploadType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, PNG_SIGNATURE)) return "image/png";
  if (startsWith(bytes, PDF_SIGNATURE)) return "application/pdf";
  return null;
}

class CorruptFileError extends Error {
  constructor() {
    super("Arquivo de imagem corrompido.");
  }
}

// JPEG: APP0 (JFIF), APP2 (perfil de cor ICC) e APP14 (Adobe) ficam; APP1 (EXIF/XMP, onde mora o GPS),
// os demais APPn e comentários saem.
const JPEG_KEEP_APP = new Set([0xe0, 0xe2, 0xee]);
const JPEG_SOS = 0xda;
const JPEG_COMMENT = 0xfe;

function stripJpeg(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff || offset + 1 >= bytes.length) throw new CorruptFileError();
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset += 1; // byte de preenchimento
      continue;
    }
    if (marker === JPEG_SOS) {
      parts.push(bytes.subarray(offset)); // dados da imagem até o fim
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      parts.push(bytes.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    if (offset + 3 >= bytes.length) throw new CorruptFileError();
    const end = offset + 2 + ((bytes[offset + 2] << 8) | bytes[offset + 3]);
    if (end > bytes.length) throw new CorruptFileError();
    const isMetadata = (marker >= 0xe0 && marker <= 0xef && !JPEG_KEEP_APP.has(marker)) || marker === JPEG_COMMENT;
    if (!isMetadata) parts.push(bytes.subarray(offset, end));
    offset = end;
  }
  return concat(parts);
}

const PNG_METADATA_CHUNKS = new Set(["tEXt", "iTXt", "zTXt", "eXIf", "tIME"]);

function stripPng(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [bytes.subarray(0, PNG_SIGNATURE.length)];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = PNG_SIGNATURE.length;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw new CorruptFileError();
    const end = offset + 12 + view.getUint32(offset);
    if (end > bytes.length) throw new CorruptFileError();
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (!PNG_METADATA_CHUNKS.has(type)) parts.push(bytes.subarray(offset, end));
    offset = end;
  }
  return concat(parts);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/**
 * Remove metadados (EXIF com GPS, textos) de JPEG e PNG sem recomprimir a imagem.
 * PDF segue como está: não há remoção segura de metadados sem uma biblioteca de PDF.
 */
export function stripMetadata(bytes: Uint8Array, type: UploadType): Uint8Array {
  if (type === "image/jpeg") return stripJpeg(bytes);
  if (type === "image/png") return stripPng(bytes);
  return bytes;
}
