import type { Post } from "./types";

/** How many posts the live feed window holds (ARCHITECTURE 6.3). */
export const FEED_PAGE = 50;

/**
 * Posts newest first. Push IDs sort in time order, so the key order is the post order and
 * no timestamp is needed.
 */
export function newestFirst(posts: Record<string, Post> | null | undefined): [string, Post][] {
  return Object.entries(posts ?? {}).sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));
}

/** The oldest key among those loaded, used to fetch the page before it. */
export function oldestKey(keys: string[]): string | null {
  return keys.length ? keys.reduce((min, k) => (k < min ? k : min)) : null;
}
