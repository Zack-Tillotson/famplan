// The only file in the app with hex values (DESIGN_SYSTEM section 2).
// Approved text/background pairings are asserted by tests/unit/contrast.test.ts.

export const colors = {
  red: "#CC0000",
  redDark: "#A30000",
  redTint: "#FDECEC",
  charcoal: "#1F1F1F",
  grayText: "#595959",
  grayBg: "#F4F4F4",
  white: "#FFFFFF",
  navy: "#12325B",
  blueTint: "#E3F0FB",
  teal: "#00695C",
  gold: "#FFC72C",
  goldTint: "#FFF4D1",
  green: "#1B6E2F",
  error: "#B3261E",
  border: "#767676",
  divider: "#D0D0D0",
} as const;

export const radius = {
  sm: 8,
  md: 16,
  block: 28,
  pill: 999,
} as const;

export const fontStack =
  'var(--font-open-sans), system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/**
 * Block tones are roles, not colors: `primary`, `secondary`, `info`, `accent` and `tint` take
 * their color from the active event theme (theme/eventThemes.ts). These are the default
 * theme's values, kept here so tests can check them. `charcoal` and `paper` never change.
 */
export const blockTones = {
  primary: { bg: colors.red, fg: colors.white, dark: true },
  secondary: { bg: colors.navy, fg: colors.white, dark: true },
  info: { bg: colors.teal, fg: colors.white, dark: true },
  accent: { bg: colors.gold, fg: colors.charcoal, dark: false },
  tint: { bg: colors.blueTint, fg: colors.charcoal, dark: false },
  charcoal: { bg: colors.charcoal, fg: colors.white, dark: true },
  paper: { bg: colors.white, fg: colors.charcoal, dark: false },
} as const;

export type BlockTone = keyof typeof blockTones;

/**
 * Approved text/background pairings and the WCAG AA ratio each must meet
 * (DESIGN_SYSTEM 2.2). Text needs 4.5. The test reads this list.
 */
export const approvedPairings: ReadonlyArray<{
  name: string;
  fg: string;
  bg: string;
  min: number;
}> = [
  { name: "white on red", fg: colors.white, bg: colors.red, min: 4.5 },
  { name: "white on redDark", fg: colors.white, bg: colors.redDark, min: 4.5 },
  { name: "white on charcoal", fg: colors.white, bg: colors.charcoal, min: 4.5 },
  { name: "white on navy", fg: colors.white, bg: colors.navy, min: 4.5 },
  { name: "white on teal", fg: colors.white, bg: colors.teal, min: 4.5 },
  { name: "charcoal on gold", fg: colors.charcoal, bg: colors.gold, min: 4.5 },
  { name: "charcoal on white", fg: colors.charcoal, bg: colors.white, min: 4.5 },
  { name: "charcoal on grayBg", fg: colors.charcoal, bg: colors.grayBg, min: 4.5 },
  { name: "grayText on white", fg: colors.grayText, bg: colors.white, min: 4.5 },
  { name: "grayText on grayBg", fg: colors.grayText, bg: colors.grayBg, min: 4.5 },
  { name: "charcoal on redTint", fg: colors.charcoal, bg: colors.redTint, min: 4.5 },
  { name: "charcoal on blueTint", fg: colors.charcoal, bg: colors.blueTint, min: 4.5 },
  { name: "charcoal on goldTint", fg: colors.charcoal, bg: colors.goldTint, min: 4.5 },
  { name: "red text on white", fg: colors.red, bg: colors.white, min: 4.5 },
  { name: "red text on grayBg", fg: colors.red, bg: colors.grayBg, min: 4.5 },
  { name: "error text on white", fg: colors.error, bg: colors.white, min: 4.5 },
  { name: "green text on white", fg: colors.green, bg: colors.white, min: 4.5 },
  { name: "white on green", fg: colors.white, bg: colors.green, min: 4.5 },
  // UI components and focus indicators need 3:1 (WCAG 1.4.11).
  { name: "input border on white", fg: colors.border, bg: colors.white, min: 3 },
  { name: "navy focus ring on white", fg: colors.navy, bg: colors.white, min: 3 },
  { name: "navy focus ring on gold", fg: colors.navy, bg: colors.gold, min: 3 },
  { name: "white focus ring on red", fg: colors.white, bg: colors.red, min: 3 },
  { name: "white focus ring on charcoal", fg: colors.white, bg: colors.charcoal, min: 3 },
  { name: "white focus ring on navy", fg: colors.white, bg: colors.navy, min: 3 },
  { name: "white focus ring on teal", fg: colors.white, bg: colors.teal, min: 3 },
];
