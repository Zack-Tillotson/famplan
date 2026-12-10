import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import { qrData } from "@/lib/qr";
import { eventLink } from "@/lib/url";

// Rasterises the QR matrix the same way the screen draws it, then decodes it with an independent
// reader. So the test proves a phone camera would read the link, not just that a code rendered.
function decode(text: string): string | null {
  const { size, isDark, modules } = qrData(text);
  const scale = 6;
  const side = size * scale;
  const rgba = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let y = 0; y < modules; y += 1) {
    for (let x = 0; x < modules; x += 1) {
      if (!isDark(x, y)) continue;
      for (let dy = 0; dy < scale; dy += 1) {
        for (let dx = 0; dx < scale; dx += 1) {
          const px = ((y + 4) * scale + dy) * side + (x + 4) * scale + dx;
          rgba[px * 4] = 0;
          rgba[px * 4 + 1] = 0;
          rgba[px * 4 + 2] = 0;
        }
      }
    }
  }
  return jsQR(rgba, side, side)?.data ?? null;
}

describe("QR code for sharing (FR-006)", () => {
  it("encodes the event link so a phone camera reads the exact URL", () => {
    const url = eventLink("https://famplan-2026.web.app", "3f1c0a52-8d4b-4c1e-9a7b-2e6f0d9c1a11");
    expect(decode(url)).toBe(url);
  });

  it("round-trips a local development link too", () => {
    const url = eventLink("http://192.168.1.20:3002", "3f1c0a52-8d4b-4c1e-9a7b-2e6f0d9c1a11");
    expect(decode(url)).toBe(url);
  });
});
