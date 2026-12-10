import { DateTime } from "luxon";

// All events are in one time zone (PRD: Mountain Time). Times are stored as UTC epoch ms.
export const EVENT_ZONE = "America/Denver";

/** True when the Denver wall-time exists on the calendar (rejects e.g. 2026-02-30). */
export function isValidDenverDateTime(date: string, time: string): boolean {
  return DateTime.fromISO(`${date}T${time}`, { zone: EVENT_ZONE }).isValid;
}

/** Converts a Denver wall-time ("2026-11-26", "14:00") to UTC epoch milliseconds. */
export function denverToEpochMs(date: string, time: string): number {
  const dt = DateTime.fromISO(`${date}T${time}`, { zone: EVENT_ZONE });
  if (!dt.isValid) throw new Error(`Invalid date or time: ${date} ${time}`);
  return dt.toMillis();
}

/** Splits an epoch into the "YYYY-MM-DD" and "HH:mm" values of the Denver wall-time, for form inputs. */
export function epochMsToDenverInputs(ms: number): { date: string; time: string } {
  const dt = DateTime.fromMillis(ms, { zone: EVENT_ZONE });
  return { date: dt.toFormat("yyyy-LL-dd"), time: dt.toFormat("HH:mm") };
}

/** Display text such as "Thu, Nov 26 · 2:00 PM MST". The zone label follows daylight saving. */
export function formatDenver(ms: number): string {
  return DateTime.fromMillis(ms, { zone: EVENT_ZONE })
    .setLocale("en-US")
    .toFormat("ccc, LLL d · h:mm a ZZZZ");
}
