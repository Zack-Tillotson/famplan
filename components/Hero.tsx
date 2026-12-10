"use client";

import Box from "@mui/material/Box";
import type { ReactNode } from "react";

/** A row of themed symbols, repeated well past the screen width and clipped, so it always fills. */
function IconRow({ icons }: { icons: readonly string[] }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        display: "flex",
        gap: "14px",
        overflow: "hidden",
        whiteSpace: "nowrap",
        fontSize: "1.75rem",
        lineHeight: 1,
        py: 1.5,
        userSelect: "none",
        "& > span": { flex: "0 0 auto" },
      }}
    >
      {Array.from({ length: 80 }, (_, i) => (
        <span key={i}>{icons[i % icons.length]}</span>
      ))}
    </Box>
  );
}

export type HeroProps = {
  children: ReactNode;
  /** Themed symbols for the top row. Empty for none. */
  icons?: readonly string[];
  /** A striped band across the very top, in the theme's second color. */
  stripe?: boolean;
};

/**
 * Full-width hero band: edge to edge, square corners, no outer margin. The text inside stays in
 * the same centered column as the page below it. White text on the primary color (the
 * `on-dark` class turns the focus ring white).
 */
export function Hero({ children, icons = [], stripe = false }: HeroProps) {
  return (
    <Box
      component="header"
      className="on-dark"
      sx={{ width: "100%", bgcolor: "primary.main", color: "primary.contrastText", overflow: "hidden" }}
    >
      {stripe && <Box aria-hidden="true" sx={{ height: 12, bgcolor: "secondary.main" }} />}
      {icons.length > 0 && <IconRow icons={icons} />}
      <Box sx={{ maxWidth: 720, mx: "auto", px: { xs: 3, sm: 4 }, pt: icons.length ? 1 : 3, pb: { xs: 3, sm: 4 } }}>
        {children}
      </Box>
    </Box>
  );
}
