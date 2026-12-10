import { describe, expect, it } from "vitest";
import { cleanPath } from "@/lib/analytics";

const EVENT_ID = "3f1c0a52-8d4b-4c1e-9a7b-2e6f0d9c1a11";

// The event ID is the access secret (ARCHITECTURE 7.3). Analytics must never see it.
describe("analytics page paths", () => {
  it("drops the event ID query string", () => {
    expect(cleanPath(`/e/?id=${EVENT_ID}`)).toBe("/e/");
    expect(cleanPath(`/e/edit/?id=${EVENT_ID}`)).toBe("/e/edit/");
  });

  it("drops fragments and keeps ordinary paths", () => {
    expect(cleanPath("/admin/#top")).toBe("/admin/");
    expect(cleanPath("/")).toBe("/");
    expect(cleanPath("")).toBe("/");
  });
});
