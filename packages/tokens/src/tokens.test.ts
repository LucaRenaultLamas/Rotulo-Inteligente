import { describe, expect, test } from "vitest";
import { tokens } from "./tokens.ts";
import { toCssVariables, flattenTokens } from "./css.ts";

const HEX_COLOR = /^#[0-9a-f]{6}$/;

describe("tokens", () => {
  test("every token has a non-empty value", () => {
    const entries = flattenTokens(tokens);
    expect(entries.length).toBeGreaterThan(0);
    for (const [name, value] of entries) {
      expect(value, name).not.toBe("");
    }
  });

  test("every color is a lowercase 6-digit hex", () => {
    for (const [name, value] of flattenTokens({ color: tokens.color })) {
      expect(value, name).toMatch(HEX_COLOR);
    }
  });

  test("tag status badges reuse the status palette", () => {
    expect(tokens.color.badge.tagGenerated).toEqual(tokens.color.status.info);
    expect(tokens.color.badge.tagWritten).toEqual(tokens.color.status.warning);
    expect(tokens.color.badge.tagActive).toEqual(tokens.color.status.success);
    expect(tokens.color.badge.fromPrescription).toEqual(tokens.color.status.success);
    expect(tokens.color.badge.defaultDosage).toEqual(tokens.color.status.neutral);
  });
});

describe("toCssVariables", () => {
  test("flattens nested keys into kebab-case custom properties", () => {
    const css = toCssVariables({ color: { textPrimary: "#14232b", status: { success: { bg: "#e5f5ea" } } } });
    expect(css).toContain("--color-text-primary: #14232b;");
    expect(css).toContain("--color-status-success-bg: #e5f5ea;");
    expect(css.startsWith(":root {")).toBe(true);
  });

  test("emits one custom property per token", () => {
    const css = toCssVariables(tokens);
    const declarations = css.match(/^\s+--[a-z0-9-]+: .+;$/gm) ?? [];
    expect(declarations).toHaveLength(flattenTokens(tokens).length);
  });
});
