"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { Rsvp } from "@/lib/types";

/** "Who's coming" list (FR-002). Everyone sees each reply's status and headcount. */
export function RsvpList({ rsvps }: { rsvps: Record<string, Rsvp> }) {
  const entries = Object.entries(rsvps).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  if (entries.length === 0) {
    return (
      <Box sx={{ bgcolor: "background.paper", borderRadius: "16px", p: 3 }}>
        <Typography variant="body1">No replies yet. Be the first to say whether you&apos;re coming.</Typography>
      </Box>
    );
  }
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, bgcolor: "background.paper", borderRadius: "16px", overflow: "hidden" }}>
      {entries.map(([id, r]) => (
        <Box component="li" key={id} sx={{ display: "flex", justifyContent: "space-between", gap: 2, p: 2, borderBottom: "1px solid #D0D0D0", "&:last-child": { borderBottom: 0 } }}>
          <Typography variant="body1" sx={{ overflowWrap: "anywhere", fontWeight: 600 }}>
            {r.name}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
            {r.status === "attending" ? `Coming · ${r.headcount ?? 1}` : "Can't make it"}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
