"use client";

import Typography from "@mui/material/Typography";
import { headcountStats, potluckSummary } from "@/lib/stats";
import type { PotluckClaim, PotluckItem, Rsvp } from "@/lib/types";
import { Block } from "@/theme/Block";

export type StatsBlockProps = {
  rsvps: Record<string, Rsvp> | null;
  items: Record<string, PotluckItem> | null;
  claims: Record<string, PotluckClaim> | null;
};

/**
 * Charcoal stats block (FR-005). Live: it recomputes whenever replies or sign-ups change.
 * Announced politely to screen readers.
 */
export function StatsBlock({ rsvps, items, claims }: StatsBlockProps) {
  const head = headcountStats(rsvps);
  const food = potluckSummary(items, claims);

  return (
    <Block tone="charcoal" aria-live="polite">
      <Typography variant="body2" sx={{ opacity: 0.9 }}>
        Who&apos;s coming
      </Typography>
      <Typography
        component="p"
        sx={{ fontSize: { xs: "3.5rem", sm: "4.5rem" }, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums", mt: 1 }}
      >
        {head.attendingPeople}
      </Typography>
      <Typography variant="body1" sx={{ mt: 1 }}>
        {head.attendingPeople === 1 ? "person" : "people"} coming
        {" · "}
        {head.notAttendingResponses} can&apos;t make it
      </Typography>
      {food.suggestedTotal > 0 && (
        <Typography variant="body1" sx={{ mt: 2, fontWeight: 700 }}>
          Potluck: {food.suggestedCovered} of {food.suggestedTotal} covered
          {food.stillNeeded.length > 0 && <> · still needed: {food.stillNeeded.join(", ")}</>}
        </Typography>
      )}
    </Block>
  );
}
