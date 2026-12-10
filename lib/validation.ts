import { limits } from "./limits";

/** Cleans a display name: trims, collapses runs of spaces, and caps the length. */
export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, limits.displayNameMax);
}

/**
 * Parses a headcount or quantity. Returns a whole number from 1 to 999, or null when the text
 * isn't one (empty, zero, negative, decimal, too large, or not a number).
 */
export function parseCount(raw: string | number): number | null {
  const text = String(raw).trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n >= limits.countMin && n <= limits.countMax ? n : null;
}

export type TextResult = { ok: true; value: string } | { ok: false; error: string };

/** Validates a potluck item name (FR-007, FR-009). */
export function validateItemName(raw: string): TextResult {
  const value = raw.replace(/\s+/g, " ").trim();
  if (!value) return { ok: false, error: "Add a name for the dish" };
  if (value.length > limits.potluckItemNameMax) {
    return { ok: false, error: `Keep it to ${limits.potluckItemNameMax} characters or fewer` };
  }
  return { ok: true, value };
}

/** Validates a person's display name when one is required. */
export function validateDisplayName(raw: string): TextResult {
  const value = cleanName(raw);
  if (!value) return { ok: false, error: "Add your name so others know who replied" };
  return { ok: true, value };
}
