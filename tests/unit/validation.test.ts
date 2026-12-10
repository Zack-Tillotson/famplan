import { describe, expect, it } from "vitest";
import { cleanName, parseCount, validateDisplayName, validateItemName } from "@/lib/validation";
import { limits } from "@/lib/limits";

describe("cleanName (M3.1)", () => {
  it("trims, collapses spaces and caps the length", () => {
    expect(cleanName("  Aunt   Carol ")).toBe("Aunt Carol");
    expect(cleanName("x".repeat(100))).toHaveLength(limits.displayNameMax);
  });
});

describe("parseCount", () => {
  it("accepts whole numbers 1 to 999", () => {
    expect(parseCount("1")).toBe(1);
    expect(parseCount(" 12 ")).toBe(12);
    expect(parseCount(999)).toBe(999);
  });

  it("rejects everything else", () => {
    for (const bad of ["", "0", "-1", "1.5", "1000", "abc", "1e3", " "]) {
      expect(parseCount(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe("validateItemName", () => {
  it("requires a name and caps the length", () => {
    expect(validateItemName("  Mashed potatoes ")).toEqual({ ok: true, value: "Mashed potatoes" });
    expect(validateItemName("   ").ok).toBe(false);
    expect(validateItemName("x".repeat(limits.potluckItemNameMax + 1)).ok).toBe(false);
  });
});

describe("validateDisplayName", () => {
  it("requires a name", () => {
    expect(validateDisplayName("  ").ok).toBe(false);
    expect(validateDisplayName("Sam")).toEqual({ ok: true, value: "Sam" });
  });
});
