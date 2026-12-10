import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { approvedPairings, blockTones, colors } from "@/theme/tokens";

describe("approved color pairings (DESIGN_SYSTEM 2.2)", () => {
  for (const p of approvedPairings) {
    it(`${p.name} meets ${p.min}:1`, () => {
      expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(p.min);
    });
  }
});

describe("block tones", () => {
  for (const [tone, { bg, fg }] of Object.entries(blockTones)) {
    it(`${tone} block text meets 4.5:1`, () => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("the on-dark focus-ring class is applied exactly to tones with white text", () => {
    for (const { fg, dark } of Object.values(blockTones)) {
      expect(dark).toBe(fg === colors.white);
    }
  });
});

describe("brand red vs error red", () => {
  it("are too close to tell apart, so errors must never rely on color alone", () => {
    // DESIGN_SYSTEM 2.3: documents why errors always carry an icon and text.
    expect(contrastRatio(colors.red, colors.error)).toBeLessThan(1.5);
  });
});
