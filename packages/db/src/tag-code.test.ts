import { describe, expect, test } from "vitest";
import { formatTagCode, normalizeTagCode } from "./tag-code.ts";

describe("normalizeTagCode", () => {
  test("accepts the canonical 12-char code", () => {
    expect(normalizeTagCode("8F3KQ2X9NM7T")).toBe("8F3KQ2X9NM7T");
  });

  test("ignores hyphens, spaces and case", () => {
    expect(normalizeTagCode(" 8f3k-q2x9 nm7t ")).toBe("8F3KQ2X9NM7T");
  });

  test("reads I and L as 1 and O as 0 (Crockford)", () => {
    expect(normalizeTagCode("8F3K-Q2X9-IO7T")).toBe("8F3KQ2X9107T");
    expect(normalizeTagCode("LLLLOOOO0000")).toBe("111100000000");
  });

  test("rejects wrong length", () => {
    expect(normalizeTagCode("8F3KQ2X9LM7")).toBeNull();
    expect(normalizeTagCode("8F3KQ2X9NM7TX")).toBeNull();
    expect(normalizeTagCode("")).toBeNull();
  });

  test("rejects U, which Crockford excludes", () => {
    expect(normalizeTagCode("8F3KQ2X9LM7U")).toBeNull();
  });
});

describe("formatTagCode", () => {
  test("groups in blocks of 4 (8F3K-Q2X9-NM7T)", () => {
    expect(formatTagCode("8F3KQ2X9NM7T")).toBe("8F3K-Q2X9-NM7T");
  });

  test("formats any accepted input", () => {
    expect(formatTagCode("8f3k q2x9 nm7t")).toBe("8F3K-Q2X9-NM7T");
  });

  test("throws on an invalid code", () => {
    expect(() => formatTagCode("invalido")).toThrow(/código de tag inválido/i);
  });
});
