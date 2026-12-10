import { describe, expect, it } from "vitest";
import { validateEventForm } from "@/lib/schemas";
import { limits } from "@/lib/limits";

const valid = {
  title: "Thanksgiving",
  date: "2026-11-26",
  time: "14:00",
  location: "123 Main St",
  description: "Bring an appetite.",
  theme: "default",
};

describe("event form validation (M2.2)", () => {
  it("accepts valid input and trims text", () => {
    const r = validateEventForm({ ...valid, title: "  Thanksgiving  " });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.values.title).toBe("Thanksgiving");
  });

  it("allows an empty description", () => {
    expect(validateEventForm({ ...valid, description: "", theme: "default" }).ok).toBe(true);
  });

  it("requires title, date, time and location", () => {
    const r = validateEventForm({ title: " ", date: "", time: "", location: "", description: "", theme: "default" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["date", "location", "time", "title"]);
    }
  });

  it("enforces the length limits from lib/limits.ts", () => {
    expect(validateEventForm({ ...valid, title: "x".repeat(limits.eventTitleMax) }).ok).toBe(true);
    expect(validateEventForm({ ...valid, title: "x".repeat(limits.eventTitleMax + 1) }).ok).toBe(false);
    expect(validateEventForm({ ...valid, location: "x".repeat(limits.eventLocationMax + 1) }).ok).toBe(false);
    expect(validateEventForm({ ...valid, description: "x".repeat(limits.eventDescriptionMax + 1) }).ok).toBe(false);
  });

  it("rejects a date that doesn't exist, on the date field", () => {
    const r = validateEventForm({ ...valid, date: "2026-02-30" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.date).toMatch(/isn't valid/);
  });
});
