"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { useEventThemeSpec } from "@/theme/EventThemeProvider";
import { asHttpUrl } from "@/lib/url";
import { formatDenver } from "@/lib/time";
import type { EventDetails } from "@/lib/types";
import { Block } from "@/theme/Block";

/**
 * Header block with the event's title, time and place (DESIGN_SYSTEM 6.1). Its color comes from
 * the event's theme. Themes with `stripe` get a decorative band and symbols, both hidden from
 * screen readers.
 */
export function EventHeader({ details }: { details: EventDetails }) {
  const link = asHttpUrl(details.location);
  const theme = useEventThemeSpec();
  return (
    <Block tone="primary" sx={{ position: "relative", overflow: "hidden" }}>
      {theme.stripe && (
        <Box aria-hidden="true" sx={{ position: "absolute", left: 0, right: 0, top: 0, height: 12, bgcolor: "secondary.main" }} />
      )}
      {theme.emoji && (
        <Typography aria-hidden="true" sx={{ fontSize: "1.75rem", letterSpacing: 4, mt: theme.stripe ? 1 : 0 }}>
          {theme.emoji}
        </Typography>
      )}
      <Typography variant="body2" sx={{ opacity: 0.9, mt: theme.emoji ? 1 : 0 }}>
        {theme.id === "default" ? "Family event" : theme.label}
      </Typography>
      <Typography variant="h1" component="h1" sx={{ mt: 0.5, color: "inherit", overflowWrap: "anywhere" }}>
        {details.title}
      </Typography>
      <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="body1" sx={{ fontWeight: 700 }}>
          {formatDenver(details.startsAt)}
        </Typography>
        <Typography variant="body1" sx={{ overflowWrap: "anywhere" }}>
          {link ? (
            <Link href={link} target="_blank" rel="noopener noreferrer" sx={{ color: "inherit", textDecorationThickness: 2 }}>
              Join online
            </Link>
          ) : (
            details.location
          )}
        </Typography>
      </Box>
    </Block>
  );
}
