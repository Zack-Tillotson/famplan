// Event themes (PRD FR-025). The organizer picks one per event; the event page then recolors
// itself. Like tokens.ts this file holds hex values, and every pairing is checked against
// WCAG AA by tests/unit/eventThemes.test.ts, so adding a theme can't silently break contrast.

export type EventThemeSpec = {
  id: string;
  /** Shown in the picker. */
  label: string;
  /** Main color: header, primary buttons, selected tab. */
  primary: string;
  /** Hover and pressed state of the main color. */
  primaryDark: string;
  primaryText: string;
  /** Second brand color: accent blocks and buttons. */
  secondary: string;
  secondaryText: string;
  /** Third block color (polls). */
  info: string;
  infoText: string;
  /** Warm accent block (potluck). */
  accent: string;
  accentText: string;
  /** Light block background (feed). Text on it is charcoal. */
  tint: string;
  /** Page background: a very light wash of the theme. */
  page: string;
  /** Decorative symbols for the header row. The row repeats them across the full width. Always aria-hidden. */
  icons: readonly string[];
  /** Add a striped band across the header, using the secondary color. */
  stripe: boolean;
};

const W = "#FFFFFF";
const C = "#1F1F1F";

export const EVENT_THEMES = [
  {
    id: "default", label: "Family (default)",
    primary: "#CC0000", primaryDark: "#A30000", primaryText: W,
    secondary: "#12325B", secondaryText: W,
    info: "#00695C", infoText: W,
    accent: "#FFC72C", accentText: C,
    tint: "#E3F0FB", page: "#F4F4F4", icons: ["🏡", "🍽️", "🎉", "📸", "🧡", "🎈", "🥘", "💛"], stripe: false,
  },
  {
    id: "christmas", label: "Christmas",
    primary: "#B3202A", primaryDark: "#8C1820", primaryText: W,
    secondary: "#1B6E2F", secondaryText: W,
    info: "#0F5132", infoText: W,
    accent: "#FFC72C", accentText: C,
    tint: "#E6F2E8", page: "#F6F3EE", icons: ["🎄", "❄️", "🎁", "⛄", "🔔", "🦌", "⭐", "🍪", "🧦", "🕯️"], stripe: true,
  },
  {
    id: "new_years", label: "New Year's",
    primary: "#232A5C", primaryDark: "#161B40", primaryText: W,
    secondary: "#7A5C00", secondaryText: W,
    info: "#5B2C83", infoText: W,
    accent: "#FFD54F", accentText: C,
    tint: "#FFF3C4", page: "#F3F3F7", icons: ["🎆", "🥂", "✨", "🎉", "🕛", "🍾", "🎊", "🪩"], stripe: false,
  },
  {
    id: "thanksgiving", label: "Thanksgiving",
    primary: "#B23A00", primaryDark: "#8A2D00", primaryText: W,
    secondary: "#6D4C41", secondaryText: W,
    info: "#7A6A00", infoText: W,
    accent: "#FFB300", accentText: C,
    tint: "#FFEBD2", page: "#F7F2EC", icons: ["🦃", "🍂", "🥧", "🌽", "🍁", "🥔", "🧡", "🍽️"], stripe: false,
  },
  {
    id: "birthday_boy", label: "Birthday (boy)",
    primary: "#1565C0", primaryDark: "#0D47A1", primaryText: W,
    secondary: "#00796B", secondaryText: W,
    info: "#2E7D32", infoText: W,
    accent: "#FFB74D", accentText: C,
    tint: "#DDEEFF", page: "#F1F6FB", icons: ["🎈", "🎂", "🎉", "🎁", "🚀", "⚽", "🦖", "🎊"], stripe: true,
  },
  {
    id: "birthday_girl", label: "Birthday (girl)",
    primary: "#C2185B", primaryDark: "#8E1244", primaryText: W,
    secondary: "#7B1FA2", secondaryText: W,
    info: "#AD1457", infoText: W,
    accent: "#FFD54F", accentText: C,
    tint: "#FCE4EC", page: "#FBF3F6", icons: ["🎀", "🎂", "🌸", "🎈", "🦄", "🧁", "🎉", "💖"], stripe: true,
  },
  {
    id: "halloween", label: "Halloween",
    primary: "#4A148C", primaryDark: "#311068", primaryText: W,
    secondary: "#B84E00", secondaryText: W,
    info: "#37474F", infoText: W,
    accent: "#FF9800", accentText: C,
    tint: "#F1E6F8", page: "#F3F0F5", icons: ["🎃", "👻", "🦇", "🕸️", "🍬", "🧙", "🕷️", "💀"], stripe: false,
  },
  {
    id: "easter", label: "Easter",
    primary: "#7B1FA2", primaryDark: "#591577", primaryText: W,
    secondary: "#2E7D32", secondaryText: W,
    info: "#00838F", infoText: W,
    accent: "#FFEB3B", accentText: C,
    tint: "#F3E5F5", page: "#F6F3F8", icons: ["🐣", "🌷", "🥚", "🐰", "🌸", "🧺", "🐥", "🌼"], stripe: false,
  },
  {
    id: "july_4", label: "Fourth of July",
    primary: "#B71C1C", primaryDark: "#8B1515", primaryText: W,
    secondary: "#0D47A1", secondaryText: W,
    info: "#1A237E", infoText: W,
    accent: "#CFD8DC", accentText: C,
    tint: "#E3F2FD", page: "#F2F4F8", icons: ["🎆", "⭐", "🇺🇸", "🌭", "🎇", "🍉", "🦅", "🎉"], stripe: true,
  },
  {
    id: "hanukkah", label: "Hanukkah",
    primary: "#0D47A1", primaryDark: "#08306E", primaryText: W,
    secondary: "#546E7A", secondaryText: W,
    info: "#1565C0", infoText: W,
    accent: "#FFC107", accentText: C,
    tint: "#E3F2FD", page: "#F1F5F9", icons: ["🕎", "✨", "🕯️", "💙", "⭐", "🍩", "🪙", "🎁"], stripe: false,
  },
] as const satisfies readonly EventThemeSpec[];

export type EventThemeId = (typeof EVENT_THEMES)[number]["id"];

export const DEFAULT_THEME_ID: EventThemeId = "default";

/** Every allowed theme ID. The database rules repeat this list and a test keeps them in sync. */
export const EVENT_THEME_IDS: readonly string[] = EVENT_THEMES.map((t) => t.id);

export function isEventThemeId(value: unknown): value is EventThemeId {
  return typeof value === "string" && EVENT_THEME_IDS.includes(value);
}

/** The theme for an ID. Anything unknown, including events saved before themes existed, is the default. */
export function getEventTheme(id: unknown): EventThemeSpec & { id: EventThemeId } {
  return (EVENT_THEMES.find((t) => t.id === id) ?? EVENT_THEMES[0]) as EventThemeSpec & { id: EventThemeId };
}
