/**
 * Returns the text as a safe http(s) URL when the whole value is a link (a virtual event
 * location), otherwise null. Anything else, such as javascript: URLs, is never linked.
 */
export function asHttpUrl(text: string): string | null {
  const value = text.trim();
  if (!/^https?:\/\//i.test(value) || /\s/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** The shareable link for an event (FR-001, ARCHITECTURE 2.3). */
export function eventLink(origin: string, eventId: string): string {
  return `${origin}/e/?id=${encodeURIComponent(eventId)}`;
}
