import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EVENT_THEMES } from "@/theme/eventThemes";

describe("themed icon row (top of the event page)", () => {
  it("every theme has enough icons to fill a wide row", () => {
    for (const t of EVENT_THEMES) {
      expect(t.icons.length, t.label).toBeGreaterThanOrEqual(8);
    }
  });

  it("has no duplicate icons inside a theme's row", () => {
    for (const t of EVENT_THEMES) {
      expect(new Set(t.icons).size, t.label).toBe(t.icons.length);
    }
  });
});

describe("favicon", () => {
  it("is a simple SVG icon in the app folder", () => {
    const svg = readFileSync(path.resolve(import.meta.dirname, "../../app/icon.svg"), "utf8");
    expect(svg).toContain("<svg");
    expect(svg).toContain("#CC0000"); // red ornaments and star
    expect(svg).toContain("#1B6E2F"); // green tree
  });
});
