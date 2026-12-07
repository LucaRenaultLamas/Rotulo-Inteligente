import { describe, expect, test } from "vitest";
import { contrastRatio, requiredRatio } from "./contrast.ts";

describe("contrastRatio", () => {
  test("black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  test("same color is 1:1", () => {
    expect(contrastRatio("#0b6e69", "#0b6e69")).toBeCloseTo(1, 5);
  });

  test("is symmetric", () => {
    expect(contrastRatio("#ffffff", "#777777")).toBeCloseTo(contrastRatio("#777777", "#ffffff"), 5);
  });

  test("#777777 on white is just below AA (4.48)", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  test("rejects invalid hex", () => {
    expect(() => contrastRatio("red", "#ffffff")).toThrow(/hex/i);
  });
});

describe("requiredRatio (WCAG 2.2 AA)", () => {
  test("normal text needs 4.5", () => {
    expect(requiredRatio({ kind: "text", sizePx: 14, weight: 400 })).toBe(4.5);
  });

  test("large text (>= 24px) needs 3", () => {
    expect(requiredRatio({ kind: "text", sizePx: 24, weight: 400 })).toBe(3);
  });

  test("bold text >= 18.66px counts as large", () => {
    expect(requiredRatio({ kind: "text", sizePx: 19, weight: 700 })).toBe(3);
    expect(requiredRatio({ kind: "text", sizePx: 17, weight: 700 })).toBe(4.5);
  });

  test("non-text UI boundaries need 3", () => {
    expect(requiredRatio({ kind: "ui" })).toBe(3);
  });
});
