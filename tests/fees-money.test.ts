import { describe, expect, it } from "vitest";
import { clampToRemaining, fromCents, remainingCents, toCents } from "@/features/fees/money";

describe("fee money helpers", () => {
  it("converts to whole cents without float drift", () => {
    expect(toCents("0.1") + toCents("0.2")).toBe(30);
    expect(toCents("1500.50")).toBe(150050);
    expect(toCents(19.99)).toBe(1999);
  });

  it("treats blank, malformed and negative input as zero", () => {
    expect(toCents("")).toBe(0);
    expect(toCents("abc")).toBe(0);
    expect(toCents("-5")).toBe(0);
    expect(toCents(null)).toBe(0);
  });

  it("formats cents back to a two-decimal string", () => {
    expect(fromCents(150050)).toBe("1500.50");
    expect(fromCents(5)).toBe("0.05");
    expect(fromCents(0)).toBe("0.00");
  });

  it("works out what is still owed and never goes negative", () => {
    expect(remainingCents("1000.00", "250.50")).toBe(74950);
    expect(remainingCents("1000.00", "1000.00")).toBe(0);
    expect(remainingCents(null, "0")).toBe(0);
    expect(remainingCents("100.00", "150.00")).toBe(0);
  });

  it("clamps a typed amount to the balance", () => {
    expect(clampToRemaining("500", 30000)).toBe(30000);
    expect(clampToRemaining("100", 30000)).toBe(10000);
    expect(clampToRemaining("", 30000)).toBe(0);
  });
});
