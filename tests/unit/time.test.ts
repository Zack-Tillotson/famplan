import { describe, expect, it } from "vitest";
import { denverToEpochMs, epochMsToDenverInputs, formatDenver, isValidDenverDateTime } from "@/lib/time";

describe("Denver time (M2.1)", () => {
  it("converts winter time (MST, UTC-7) to UTC", () => {
    // 2026-11-26 14:00 MST = 21:00 UTC
    expect(denverToEpochMs("2026-11-26", "14:00")).toBe(Date.UTC(2026, 10, 26, 21, 0));
  });

  it("converts summer time (MDT, UTC-6) to UTC", () => {
    // 2026-07-04 12:00 MDT = 18:00 UTC
    expect(denverToEpochMs("2026-07-04", "12:00")).toBe(Date.UTC(2026, 6, 4, 18, 0));
  });

  it("handles the daylight saving start (2026-03-08)", () => {
    // 01:30 is still MST (UTC-7); 03:30 is already MDT (UTC-6).
    expect(denverToEpochMs("2026-03-08", "01:30")).toBe(Date.UTC(2026, 2, 8, 8, 30));
    expect(denverToEpochMs("2026-03-08", "03:30")).toBe(Date.UTC(2026, 2, 8, 9, 30));
  });

  it("handles the daylight saving end (2026-11-01)", () => {
    // 00:30 is still MDT (UTC-6); 03:30 is MST (UTC-7).
    expect(denverToEpochMs("2026-11-01", "00:30")).toBe(Date.UTC(2026, 10, 1, 6, 30));
    expect(denverToEpochMs("2026-11-01", "03:30")).toBe(Date.UTC(2026, 10, 1, 10, 30));
  });

  it("round-trips through the form inputs", () => {
    const ms = denverToEpochMs("2026-12-25", "09:15");
    expect(epochMsToDenverInputs(ms)).toEqual({ date: "2026-12-25", time: "09:15" });
  });

  it("labels the zone, following daylight saving", () => {
    expect(formatDenver(denverToEpochMs("2026-11-26", "14:00"))).toBe("Thu, Nov 26 · 2:00 PM MST");
    expect(formatDenver(denverToEpochMs("2026-07-04", "12:00"))).toBe("Sat, Jul 4 · 12:00 PM MDT");
  });

  it("rejects dates that don't exist", () => {
    expect(isValidDenverDateTime("2026-02-30", "12:00")).toBe(false);
    expect(isValidDenverDateTime("2026-13-01", "12:00")).toBe(false);
    expect(isValidDenverDateTime("2026-12-01", "25:00")).toBe(false);
    expect(isValidDenverDateTime("2026-12-01", "12:00")).toBe(true);
    expect(() => denverToEpochMs("2026-02-30", "12:00")).toThrow();
  });
});
