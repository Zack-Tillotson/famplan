"use client";

import Box, { type BoxProps } from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import { blockTones, colors, radius, type BlockTone } from "./tokens";

export type BlockProps = BoxProps & {
  tone: BlockTone;
};

/**
 * A full-width color block with the large radius from DESIGN_SYSTEM 4.4. Its color comes from
 * the active theme, so on an event page the same block recolors with the event's theme.
 * Dark blocks add the `on-dark` class, which turns the focus ring white (DESIGN_SYSTEM 2.4).
 */
export function Block({ tone, className, sx, ...rest }: BlockProps) {
  const { palette } = useTheme();
  const resolved: Record<BlockTone, { bg: string; fg: string }> = {
    primary: { bg: palette.primary.main, fg: palette.primary.contrastText },
    secondary: { bg: palette.secondary.main, fg: palette.secondary.contrastText },
    info: { bg: palette.info.main, fg: palette.info.contrastText },
    accent: { bg: palette.warning.main, fg: palette.warning.contrastText },
    tint: { bg: palette.tint, fg: colors.charcoal },
    charcoal: { bg: blockTones.charcoal.bg, fg: blockTones.charcoal.fg },
    paper: { bg: blockTones.paper.bg, fg: blockTones.paper.fg },
  };
  const { bg, fg } = resolved[tone];
  const dark = fg.toUpperCase() === colors.white;
  return (
    <Box
      className={[dark ? "on-dark" : "", className ?? ""].filter(Boolean).join(" ")}
      sx={{
        bgcolor: bg,
        color: fg,
        borderRadius: `${radius.block}px`,
        p: { xs: 3, sm: 4 },
        ...sx,
      }}
      {...rest}
    />
  );
}
