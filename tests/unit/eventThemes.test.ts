import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { EVENT_THEMES, EVENT_THEME_IDS, getEventTheme, isEventThemeId } from "@/theme/eventThemes";

const WHITE = "#FFFFFF";
const CHARCOAL = "#1F1F1F";
const TRACK = "#E0E0E0";
const NAVY = "#12325B";

// Each pairing and the WCAG AA minimum it must meet (text 4.5:1, UI and focus 3:1).
function checks(t: (typeof EVENT_THEMES)[number]) {
  return [
    ["primary text on primary", t.primaryText, t.primary, 4.5],
    ["white on primary dark", WHITE, t.primaryDark, 4.5],
    ["primary on page (links, outlined buttons)", t.primary, t.page, 4.5],
    ["secondary text on secondary", t.secondaryText, t.secondary, 4.5],
    ["secondary on white", t.secondary, WHITE, 3],
    ["info text on info", t.infoText, t.info, 4.5],
    ["accent text on accent", t.accentText, t.accent, 4.5],
    ["charcoal on tint", CHARCOAL, t.tint, 4.5],
    ["charcoal on page", CHARCOAL, t.page, 4.5],
    ["gray text on page", "#595959", t.page, 4.5],
    ["primary progress bar on track", t.primary, TRACK, 3],
    ["info progress bar on track", t.info, TRACK, 3],
    ["focus ring on page", NAVY, t.page, 3],
    ["focus ring on tint", NAVY, t.tint, 3],
    ["focus ring on accent", NAVY, t.accent, 3],
  ] as const;
}

describe("event themes (FR-025)", () => {
  for (const t of EVENT_THEMES) {
    describe(t.label, () => {
      for (const [name, fg, bg, min] of checks(t)) {
        it(`${name} meets ${min}:1`, () => {
          expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min);
        });
      }
    });
  }

  it("has unique IDs", () => {
    expect(new Set(EVENT_THEME_IDS).size).toBe(EVENT_THEME_IDS.length);
  });

  it("the database rule allows exactly these theme IDs", () => {
    const rules = readFileSync(path.resolve(import.meta.dirname, "../../firebase/database.rules.json"), "utf8");
    const line = rules.split("\n").find((l) => l.includes('"theme": { ".validate"')) ?? "";
    const allowed = [...line.matchAll(/=== '([a-z0-9_]+)'/g)].map((m) => m[1]);
    expect(allowed.sort()).toEqual([...EVENT_THEME_IDS].sort());
  });

  it("unknown or missing IDs fall back to the default theme", () => {
    expect(getEventTheme(undefined).id).toBe("default");
    expect(getEventTheme("halloween-2019").id).toBe("default");
    expect(getEventTheme("christmas").id).toBe("christmas");
  });

  it("validates theme IDs", () => {
    expect(isEventThemeId("birthday_girl")).toBe(true);
    expect(isEventThemeId("july_4")).toBe(true);
    expect(isEventThemeId("nope")).toBe(false);
    expect(isEventThemeId(undefined)).toBe(false);
  });
});
