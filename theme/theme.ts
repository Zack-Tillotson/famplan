"use client";

import { createTheme } from "@mui/material/styles";
import { colors, fontStack, radius } from "./tokens";
import type { EventThemeSpec } from "./eventThemes";

/**
 * Builds the MUI theme for an event theme (DESIGN_SYSTEM 11.4 and 12). Feature code uses plain
 * MUI components; the brand and the event theme live here.
 */
export function buildTheme(spec: EventThemeSpec) {
  return createTheme({
    cssVariables: true,
    shape: { borderRadius: radius.md },
    palette: {
      mode: "light",
      primary: { main: spec.primary, dark: spec.primaryDark, contrastText: spec.primaryText },
      secondary: { main: spec.secondary, contrastText: spec.secondaryText },
      info: { main: spec.info, contrastText: spec.infoText },
      warning: { main: spec.accent, contrastText: spec.accentText },
      success: { main: colors.green, contrastText: colors.white },
      error: { main: colors.error, contrastText: colors.white },
      text: { primary: colors.charcoal, secondary: colors.grayText },
      background: { default: spec.page, paper: colors.white },
      divider: colors.divider,
      tint: spec.tint,
    },
    typography: {
      fontFamily: fontStack,
      h1: {
        fontWeight: 800,
        fontSize: "2rem",
        lineHeight: 1.15,
        "@media (min-width:900px)": { fontSize: "2.75rem" },
      },
      h2: {
        fontWeight: 800,
        fontSize: "1.5rem",
        lineHeight: 1.2,
        "@media (min-width:900px)": { fontSize: "2rem" },
      },
      h3: { fontWeight: 700, fontSize: "1.25rem", lineHeight: 1.25 },
      body1: { fontSize: "1rem", lineHeight: 1.5 },
      body2: { fontSize: "0.875rem", lineHeight: 1.5 },
      button: { textTransform: "none", fontWeight: 700, fontSize: "1rem" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: spec.page },
          ":focus-visible": { outline: `3px solid ${colors.navy}`, outlineOffset: "2px" },
          ".on-dark :focus-visible": { outlineColor: colors.white },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: radius.pill, minHeight: 48, paddingInline: 24 },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: radius.md },
          notchedOutline: { borderWidth: 2, borderColor: colors.border },
        },
      },
      MuiChip: {
        styleOverrides: { root: { borderRadius: radius.pill, fontWeight: 600 } },
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: radius.block } },
      },
      MuiPaper: { defaultProps: { elevation: 0 } },
    },
  });
}
