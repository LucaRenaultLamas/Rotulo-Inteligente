import { describe, expect, test } from "vitest";
import { detectFileType, MAX_UPLOAD_BYTES, stripMetadata } from "./upload";

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

function segment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
}

/** JPEG mínimo: SOI, APP0 (JFIF), APP1 (Exif com GPS), COM, DQT, SOS + dados, EOI. */
function jpegWithExif(): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    ...segment(0xe0, ascii("JFIF\0")),
    ...segment(0xe1, [...ascii("Exif\0\0"), ...ascii("GPSLatitude -19.92")]),
    ...segment(0xfe, ascii("comentario")),
    ...segment(0xdb, [0, 1, 2, 3]),
    ...segment(0xda, [1, 2, 3]),
    0x12, 0x34, 0xff, 0x00, 0x56,
    0xff, 0xd9,
  ]);
}

function chunk(type: string, data: number[]): number[] {
  const n = data.length;
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff, ...ascii(type), ...data, 0, 0, 0, 0];
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function pngWithText(): Uint8Array {
  return new Uint8Array([
    ...PNG_SIGNATURE,
    ...chunk("IHDR", new Array(13).fill(1)),
    ...chunk("tEXt", ascii("Author\0Ana")),
    ...chunk("eXIf", ascii("GPS")),
    ...chunk("IDAT", [9, 9, 9]),
    ...chunk("IEND", []),
  ]);
}

const contains = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(Buffer.from(text));

describe("detectFileType", () => {
  test("JPEG by magic bytes", () => expect(detectFileType(jpegWithExif())).toBe("image/jpeg"));
  test("PNG by magic bytes", () => expect(detectFileType(pngWithText())).toBe("image/png"));
  test("PDF by magic bytes", () => expect(detectFileType(new Uint8Array(ascii("%PDF-1.7\n")))).toBe("application/pdf"));
  test("a renamed .exe is refused", () => expect(detectFileType(new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0]))).toBeNull());
  test("empty file is refused", () => expect(detectFileType(new Uint8Array())).toBeNull());
  test("limit is 10 MB", () => expect(MAX_UPLOAD_BYTES).toBe(10 * 1024 * 1024));
});

describe("stripMetadata", () => {
  test("JPEG loses EXIF (with GPS) and comments, keeps image data", () => {
    const original = jpegWithExif();
    const clean = stripMetadata(original, "image/jpeg");
    expect(contains(original, "GPSLatitude")).toBe(true);
    expect(contains(clean, "GPSLatitude")).toBe(false);
    expect(contains(clean, "Exif")).toBe(false);
    expect(contains(clean, "comentario")).toBe(false);
    expect(contains(clean, "JFIF")).toBe(true);
    expect([...clean.slice(0, 2)]).toEqual([0xff, 0xd8]);
    expect([...clean.slice(-7)]).toEqual([0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9]);
  });

  test("PNG loses text and eXIf chunks", () => {
    const clean = stripMetadata(pngWithText(), "image/png");
    expect(contains(clean, "tEXt")).toBe(false);
    expect(contains(clean, "eXIf")).toBe(false);
    expect(contains(clean, "IDAT")).toBe(true);
    expect(contains(clean, "IEND")).toBe(true);
  });

  test("truncated JPEG is rejected", () => {
    expect(() => stripMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00]), "image/jpeg")).toThrow("Arquivo de imagem corrompido");
  });

  test("PDF passes through unchanged", () => {
    const pdf = new Uint8Array(ascii("%PDF-1.7\n%%EOF"));
    expect(stripMetadata(pdf, "application/pdf")).toEqual(pdf);
  });
});
