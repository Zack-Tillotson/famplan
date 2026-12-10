import type { PotluckClaim, PotluckItem, Rsvp } from "./types";

export type HeadcountStats = {
  /** Total people coming: the sum of headcounts on "attending" replies. */
  attendingPeople: number;
  attendingResponses: number;
  notAttendingResponses: number;
};

/** Headcount totals for the stats block (FR-005). */
export function headcountStats(rsvps: Record<string, Rsvp> | null | undefined): HeadcountStats {
  const stats: HeadcountStats = { attendingPeople: 0, attendingResponses: 0, notAttendingResponses: 0 };
  for (const r of Object.values(rsvps ?? {})) {
    if (r.status === "attending") {
      stats.attendingResponses += 1;
      stats.attendingPeople += r.headcount ?? 1;
    } else if (r.status === "not_attending") {
      stats.notAttendingResponses += 1;
    }
  }
  return stats;
}

/**
 * How well a potluck item is covered. `open` is for custom items, which have no suggested
 * quantity to compare against.
 */
export type ItemStatus = "unclaimed" | "partial" | "covered" | "over" | "open";

export type ItemCoverage = {
  claimed: number;
  needed: number | null;
  status: ItemStatus;
};

/** Coverage of one item from its claims. Sign-ups are never capped; "over" is just information. */
export function itemCoverage(item: PotluckItem, claims: PotluckClaim[]): ItemCoverage {
  const claimed = claims.reduce((sum, c) => sum + c.quantity, 0);
  const needed = item.quantityNeeded ?? null;
  if (needed === null) return { claimed, needed, status: "open" };
  if (claimed === 0) return { claimed, needed, status: "unclaimed" };
  if (claimed < needed) return { claimed, needed, status: "partial" };
  return { claimed, needed, status: claimed === needed ? "covered" : "over" };
}

export type PotluckSummary = {
  /** Number of organizer-suggested items. */
  suggestedTotal: number;
  /** Suggested items that are covered or over-covered. */
  suggestedCovered: number;
  /** Names of suggested items that are unclaimed or only partly covered. */
  stillNeeded: string[];
};

/** Overall potluck picture for the stats block (FR-005). */
export function potluckSummary(
  items: Record<string, PotluckItem> | null | undefined,
  claims: Record<string, PotluckClaim> | null | undefined,
): PotluckSummary {
  const claimList = Object.values(claims ?? {});
  const summary: PotluckSummary = { suggestedTotal: 0, suggestedCovered: 0, stillNeeded: [] };
  for (const [id, item] of Object.entries(items ?? {})) {
    if (item.isCustom) continue;
    summary.suggestedTotal += 1;
    const { status } = itemCoverage(item, claimList.filter((c) => c.itemId === id));
    if (status === "covered" || status === "over") summary.suggestedCovered += 1;
    else summary.stillNeeded.push(item.name);
  }
  return summary;
}
