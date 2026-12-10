"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import QrCode2Rounded from "@mui/icons-material/QrCode2Rounded";
import { useEventThemeSpec } from "@/theme/EventThemeProvider";
import { asHttpUrl } from "@/lib/url";
import { formatDenver } from "@/lib/time";
import type { EventDetails } from "@/lib/types";
import { Hero } from "./Hero";

/**
 * Full-width hero with the event's title, time and place (DESIGN_SYSTEM 6.1). Its color and the
 * row of icons come from the event's theme. The Share button opens the link and QR code.
 */
export function EventHeader({ details, onShare }: { details: EventDetails; onShare?: () => void }) {
  const link = asHttpUrl(details.location);
  const theme = useEventThemeSpec();
  return (
    <Hero icons={theme.icons} stripe={theme.stripe}>
      <Typography variant="body2" sx={{ opacity: 0.9 }}>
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
      {onShare && (
        <Button
          variant="contained"
          startIcon={<QrCode2Rounded />}
          onClick={onShare}
          sx={{ mt: 3, bgcolor: "#FFFFFF", color: "primary.main", "&:hover": { bgcolor: "#F4F4F4" } }}
        >
          Share
        </Button>
      )}
    </Hero>
  );
}
