# Design System and Brand: Family Event Planner

| | |
|---|---|
| **Status** | Draft v0.1 |
| **Inputs** | `PRD.md` v0.4 (NFR-005, 006, 007), `ARCHITECTURE.md` v0.2 |
| **Last updated** | 2026-12-10 |
| **Implements** | Material UI (MUI) with a custom theme, Open Sans, CVS-inspired visual style |

## 1. Brand Direction

**In one line:** bold, friendly and easy to read. Big blocks of color, large rounded corners, strong type and generous spacing, so it works on a phone for people who aren't tech-savvy.

Principles:
1. **Blocks, not boxes.** Each part of a page sits in a large, full-width block of solid color with big rounded corners. Color groups content and gives it rhythm.
2. **Red leads.** The primary brand red carries the page identity and the main action. Neutrals (white, charcoal, light gray) do most of the work. Other colors appear as accent blocks.
3. **Big and plain.** Large headings, large buttons, short words. One obvious primary action per block.
4. **Color never carries meaning alone.** Every status, error and selection also uses text or an icon (NFR-005).
5. **Friendly, not corporate.** Warm microcopy. This is a family site.

### Guardrails: inspired by, not affiliated
This is a personal family app, not a CVS Health product.
- Use **no CVS name, logo, wordmark, heart mark, taglines, product imagery or app icons**.
- The palette is **CVS-inspired** (a strong red with charcoal, white and supporting accents). The values are my proposals, not official brand tokens.
- If you have access to authorized brand tokens and want to use them, only `theme/tokens.ts` changes. Nothing else in the code depends on specific hex values.
- The app name is a working title ("Family Event Planner").

## 2. Color

All contrast ratios below were calculated with the WCAG formula on 2026-12-10. AA needs 4.5:1 for normal text, 3:1 for large text (24 px, or 19 px bold) and for UI component borders and focus indicators.

### 2.1 Palette

| Token | Hex | Role | MUI slot |
|---|---|---|---|
| `red` | `#CC0000` | Primary brand color, main buttons, header blocks | `primary.main` |
| `redDark` | `#A30000` | Hover and pressed states | `primary.dark` |
| `redTint` | `#FDECEC` | Soft background for selected or highlighted items | custom token |
| `charcoal` | `#1F1F1F` | Primary text, dark blocks | `text.primary` |
| `grayText` | `#595959` | Secondary text | `text.secondary` |
| `grayBg` | `#F4F4F4` | Page background | `background.default` |
| `white` | `#FFFFFF` | Cards, text on colored blocks | `background.paper` |
| `navy` | `#12325B` | Secondary brand color, focus ring, share block | `secondary.main` |
| `blueTint` | `#E3F0FB` | Soft background (feed, info) | custom token |
| `teal` | `#00695C` | Accent block (polls) | `info.main` |
| `gold` | `#FFC72C` | Accent block (potluck), warnings | `warning.main` |
| `goldTint` | `#FFF4D1` | Soft background for warnings | custom token |
| `green` | `#1B6E2F` | Success, "covered" status | `success.main` |
| `error` | `#B3261E` | Error text and alerts | `error.main` |
| `border` | `#767676` | Input borders (3:1 minimum) | custom token |
| `divider` | `#D0D0D0` | Decorative dividers only | `divider` |

### 2.2 Approved text and background pairings

| Text on background | Ratio | Use |
|---|---|---|
| White on `red` | 5.89 | Header blocks, primary buttons |
| White on `redDark` | 8.21 | Button hover |
| White on `charcoal` | 16.48 | Stats block |
| White on `navy` | 12.86 | Share block |
| White on `teal` | 6.61 | Polls block |
| `charcoal` on `gold` | 10.56 | Potluck block |
| `charcoal` on white | 16.48 | Body text |
| `charcoal` on `grayBg` | 14.99 | Body text on the page |
| `grayText` on white | 7.00 | Secondary text |
| `grayText` on `grayBg` | 6.37 | Secondary text on the page |
| `charcoal` on `redTint` | 14.43 | Selected items |
| `charcoal` on `blueTint` | 14.22 | Feed |
| `red` text on white | 5.89 | Text buttons and links |
| `red` text on `grayBg` | 5.35 | Text buttons on the page |
| `error` text on white | 6.54 | Error messages |
| `green` text on white | 6.33 | Success text |
| White on `green` | 6.33 | Success chips |

**Rules**
- On `red`, `charcoal`, `navy` and `teal` blocks, text is **white**. On `gold` blocks, text is **charcoal**.
- **Never** put red text on a charcoal, navy or teal block, and never use white text on gold.
- A button on a red block is a **white pill with red text** (5.89:1).
- Disabled controls are exempt from contrast rules, but avoid relying on them. Prefer an explanation ("Add a name first").
- Don't use white-on-`#767676` or lighter grays for text.

### 2.3 Red means "brand", not "error"
`red` (#CC0000) and `error` (#B3261E) look nearly identical (1.11:1 between them). So errors are **never** shown by color alone: they use an error icon, a text message, and the outlined alert style. A red block never signals a problem.

### 2.4 Focus indicator
- On light surfaces: a **3 px `navy` outline with a 2 px offset** (12.86:1 on white).
- On `red`, `charcoal`, `navy` and `teal` blocks: a **white outline** (5.89 to 16.48:1). A navy ring on red would only reach 2.18:1 and fail, so the block component switches the ring color.
- On `gold` blocks, the default navy ring works (8.24:1).

### 2.5 Which block gets which color

| Section or element | Block color | Why |
|---|---|---|
| Event header (title, date, place) | `red` | The identity of the page |
| Stats (headcount, potluck coverage) | `charcoal` | Big white numbers stand out |
| RSVP | white card on `grayBg` | Primary action, calm background |
| Who's coming | `grayBg` / white | Long list, needs to be quiet |
| Share (copy link, QR) | `navy` | Distinct action, away from the red |
| Potluck | `gold` header block, white item cards | Warm, food-like |
| Feed | `blueTint` composer, white posts | Photos stand out against white |
| Polls | `teal` header block, white poll cards | Distinct from other sections |

Blocks are for grouping and mood, not meaning. The same information is always in the heading text.

## 3. Typography

**Open Sans** (variable font), self-hosted at build time with `next/font/google`. Per Next.js docs, fonts are served from your own domain and the browser sends no requests to Google. That fits the privacy goal (the event URL is a secret) and simplifies the Content Security Policy.

Fallback stack: `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`.

| Style | Mobile | Desktop | Weight | Line height | Use |
|---|---|---|---|---|---|
| `h1` | 32 px | 44 px | 800 | 1.15 | Event title |
| `h2` | 24 px | 32 px | 800 | 1.2 | Block headings |
| `h3` | 20 px | 24 px | 700 | 1.25 | Card titles |
| `h4` | 18 px | 20 px | 700 | 1.3 | Small headings |
| `body1` | 16 px | 16 px | 400 | 1.5 | Default text |
| `body2` | 14 px | 14 px | 400 | 1.5 | Secondary text, timestamps |
| `button` | 16 px | 16 px | 700 | 1.2 | Buttons (sentence case) |
| `stat` (custom use) | 56 px | 72 px | 800 | 1.0 | Big numbers in the stats block |

Rules:
- Minimum text size is 14 px, and only for secondary text. Anything the user must read or act on is 16 px or larger.
- **Sentence case** everywhere. No all-caps.
- Use `font-variant-numeric: tabular-nums` for stats so numbers don't jump as they update.
- Layouts must survive 200% text zoom without clipping or horizontal scrolling.
- Left-align text. No justified text.

## 4. Shape, Elevation and Spacing

### 4.1 Radius

| Token | Value | Use |
|---|---|---|
| `radius.sm` | 8 px | Small chips inside tight spaces |
| `radius.md` | 16 px | Inputs, small cards, feed photos (20 px) |
| `radius.block` | 28 px | **Color blocks** (the signature shape) |
| `radius.pill` | 999 px | Buttons, tabs, chips, toggles |

MUI's `shape.borderRadius` is set to **16**. In MUI's `sx` prop, a numeric `borderRadius` is a *multiplier* of that value (`borderRadius: 2` is 32 px), so use the exported tokens by name (`radius.block`) instead of bare numbers.

### 4.2 Elevation
Flat by default. Blocks are separated by color and spacing, not shadows. The only shadow is a soft one on dialogs and the snackbar so they read as floating. Components use `elevation={0}` (MUI Paper and Card), and `disableElevation` on buttons.

### 4.3 Spacing and layout
- 8 px grid (MUI `theme.spacing(1) = 8 px`).
- Page gutter: 12 px on phones, 24 px from `sm` up. Gap between blocks: 12 px (phone), 16 px (larger).
- Block padding: 24 px (phone), 32 px (larger).
- Content column: max width **720 px**, centered. Blocks are full width within it. The design is a single column on every screen size.
- Breakpoints: MUI defaults (`xs` 0, `sm` 600, `md` 900, `lg` 1200).
- Minimum touch target: **48 × 48 px**, with at least 8 px between targets.

### 4.4 Block anatomy
```
┌─────────────────────────────────────────┐  radius.block (28 px)
│  padding 24                             │
│  Eyebrow label (body2)                  │
│  Block heading (h2)                     │
│  Content ...                            │
│  [ Primary action  (pill, 48 px) ]      │
└─────────────────────────────────────────┘
```
Block variants: `red`, `charcoal`, `navy`, `teal`, `gold`, `tint` (a light tint), `paper` (white).

## 5. Component Guidelines (MUI)

All components come from `@mui/material`. Brand treatment is applied in the theme (`components` overrides) so feature code uses plain MUI components.

| Component | Treatment |
|---|---|
| **Button** | Pill, 48 px minimum height, bold, no uppercase, no elevation. *Primary:* red contained. *Secondary:* red outlined (2 px). *On a dark block:* white contained with red text. *Text:* red text. Hover darkens to `redDark`. |
| **IconButton** | 48 px target, with an `aria-label` always. |
| **ToggleButtonGroup** | RSVP choice and similar. Two large pill options, selected one is filled with a check icon plus label. |
| **TextField** | Outlined, 16 px radius, 2 px border in `border` color, visible label (never placeholder-only), helper text for limits and errors. |
| **Select / date / time** | Native `type="date"` and `type="time"` inputs (best on phones), styled as TextField. |
| **Tabs** | Pill style: the indicator is hidden and the selected tab is a filled pill. Full width on phones. Keep MUI's built-in tablist semantics. |
| **Card / Paper** | White, `radius.md` (16 px) for items inside a block. No shadow. |
| **Chip** | Pill, text plus icon. Status chips (unclaimed, partial, covered, over) always include a text label and an icon. |
| **LinearProgress** | 12 px tall, pill ends. **Always paired with text** ("2 of 4 signed up"). The fill vs. track is 4.46:1, but the text carries the meaning. |
| **Dialog** | Full screen on phones, 28 px radius centered on larger screens. Used for the QR code, forms and confirmations. |
| **Alert / Snackbar** | Outlined style with a leading icon. Errors say what happened and what to do next. |
| **Skeleton** | Loading placeholders at block shape, so layout doesn't jump. |
| **Avatar** | Initials of the display name. Color picked deterministically from the block palette with its approved text color. No profile photos. |
| **Badge, Fab** | Not used. |
| **Tooltip** | Not used. Touch devices can't rely on hover, so important info is visible text. |

### Stats block
The headline figure ("**12** people coming") uses the `stat` style in white on `charcoal`, with a short caption. Underneath, a small list shows potluck coverage ("3 of 5 items covered") with status chips. Updates are announced politely to screen readers (PRD FR-005).

### Potluck item card
Name and "needed vs. signed up" text, a progress bar, a status chip (icon plus text), the names and quantities of people bringing it, and a **"I'll bring this"** pill button. Over-covered items show a neutral "Plenty" chip, never a warning, because the app is permissive.

### Forms
One column, large fields, one primary button at the bottom of the block. Limits (PRD section 9) appear as helper text only when relevant (for example a character counter near the limit).

## 6. Page Compositions (mobile first)

### 6.1 Event page, Overview
```
┌──────────────────────────────┐
│ RED BLOCK                    │
│ Family event                 │
│ Thanksgiving at Grandma's    │  h1, white
│ [📅 Thu, Nov 26 · 2:00 PM MST]│  white pill chips
│ [📍 123 Main St]             │
└──────────────────────────────┘
┌──────────────────────────────┐
│ cover photo (radius.block)   │
└──────────────────────────────┘
┌──────────────────────────────┐
│ WHITE CARD: Are you coming?  │
│ [ ✓ Attending ][ Not attending ]
│ How many people?  [ − ] 2 [ + ]
│ Your name [____________]     │
│ [ Save my RSVP ]             │
└──────────────────────────────┘
┌──────────────────────────────┐
│ CHARCOAL BLOCK               │
│ 12          people coming    │  stat style
│ 8 replies · 2 can't make it  │
│ Potluck: 3 of 5 covered      │
└──────────────────────────────┘
┌──────────────────────────────┐
│ Who's coming (list)          │
└──────────────────────────────┘
┌──────────────────────────────┐
│ NAVY BLOCK  Share this event │
│ [ Copy link ] [ Show QR ]    │
└──────────────────────────────┘
        [ Overview | Potluck | Feed | Polls ]   ← pill tabs
```
Where the tabs sit (top under the header or sticky at the bottom) is a layout decision for implementation. Either is fine if they're reachable with one thumb and keyboard accessible.

### 6.2 Other sections
- **Potluck:** gold header block ("What's for dinner?"), then white item cards, then an "Add something else" pill button.
- **Feed:** blue-tint composer block (text field, "Add photo", "Post"), then posts newest-first as white cards with name, time and content. Photos use `radius.md` with a lightbox.
- **Polls:** teal header block with "Start a poll", then white poll cards. Each option is a full-width button with a result bar and count.
- **Organizer pages (`/admin/…`):** same system. Event list as white cards inside a red header block.
- **Landing (`/`):** one red block with a short message and no event list. 404 and "Event not found" use the same layout with friendly copy.

## 7. Iconography and Imagery
- **Icons:** `@mui/icons-material`, **Rounded** variants, imported per icon (for example `@mui/icons-material/CalendarMonthRounded`) to keep the bundle small. Icons accompany text. They never replace it, except in universally clear cases (close, back), and those get an `aria-label`.
- **Photos:** user-supplied, shown with rounded corners. The cover photo sits in its own block. With no cover photo, the header block shows a simple pattern in the block color.
- **No stock imagery, mascots or brand art.** Keep the app clean and let family photos be the visuals.

## 8. Motion
- Short, simple transitions (150 to 250 ms) for tabs, dialogs and press states.
- No decorative animation. Live number changes may fade, nothing more.
- Respect `prefers-reduced-motion`: remove transitions and ripples.

## 9. Voice and Content
Friendly, plain, short. Examples:

| Situation | Copy |
|---|---|
| RSVP prompt | "Are you coming?" |
| After saving | "Got it, thanks, [name]!" |
| Potluck sign-up | "I'll bring this" |
| Potluck item has plenty | "Plenty so far" |
| Empty feed | "No posts yet. Be the first to say hi." |
| Event not found | "We couldn't find that event. Check the link you were given." |
| Upload failed | "That photo didn't upload. Check your connection and try again." |
| Delete confirmation | "Delete this event? This can't be undone, and everyone's replies and photos will be removed." |

Times are always shown with the zone ("2:00 PM MST"/"MDT"). Use "people" rather than "heads". Avoid jargon (no "RSVP'd", say "replied").

## 10. Accessibility Rules for the Design System
Applies on top of NFR-005 (WCAG 2.1 AA):
1. Use only the approved color pairings in 2.2.
2. Show a visible focus ring (2.4) on every interactive element. Never remove outlines.
3. Touch targets are at least 48 px.
4. Every form field has a visible label. Errors are linked to their field and use icon plus text.
5. Status is never conveyed by color alone (chips, progress, selected state, errors).
6. QR code has a text alternative and the link is visible as text.
7. Dialogs trap focus, close on Escape, and return focus to the trigger.
8. Layouts reflow at 320 px width and survive 200% zoom.
9. Live regions (stats, poll counts) use polite announcements and don't fire on every tiny change.
10. MUI components are a good base but are not automatically compliant once restyled, so every themed component is checked with axe and a manual pass (ARCHITECTURE section 11).

## 11. Implementation

### 11.1 Packages
`@mui/material`, `@emotion/react`, `@emotion/styled`, `@mui/material-nextjs` (with `@emotion/cache`), `@mui/icons-material`. Use latest stable versions and pin them. Do **not** add MUI X (date pickers, data grid): native inputs are better on phones and keep the bundle small.

### 11.2 Setup notes
- **Style extraction.** Wrap the app in `AppRouterCacheProvider` from `@mui/material-nextjs` so Emotion styles are collected at build time and written into the static HTML. Per MUI's docs, import it from the entry that matches the Next.js major version in use (for example `@mui/material-nextjs/v15-appRouter`). Verify the path at install time.
- **Theme.** Create the theme in a file marked `'use client'`, with `cssVariables: true`, and wrap children in `ThemeProvider`.
- **Font.** Load Open Sans with `next/font/google` and a CSS variable (`--font-open-sans`), then point `typography.fontFamily` at the variable.
- **Static export.** All theme and component code is client-side, which is compatible with `output: 'export'`. Confirm in the first build that the styles and font files appear in `out/`.
- **CSP.** Emotion injects inline `<style>` tags, so the Content Security Policy needs `style-src 'unsafe-inline'` (a nonce isn't possible on a static host). Fonts are self-hosted, so no external font domains are needed.

### 11.3 Files
```
theme/
  tokens.ts       colors, radius, spacing, font stack (the only file with hex values)
  theme.ts        createTheme(...) using the tokens (client module)
  Block.tsx       <Block tone="red|charcoal|navy|teal|gold|tint|paper"> with the focus-ring switch
app/layout.tsx    font, AppRouterCacheProvider, ThemeProvider, CssBaseline
```

### 11.4 Starting point for `theme/theme.ts`
A sketch to build from, not final code:

```tsx
'use client';
import { createTheme } from '@mui/material/styles';
import { colors, radius } from './tokens';

export const theme = createTheme({
  cssVariables: true,
  shape: { borderRadius: 16 },
  palette: {
    mode: 'light',
    primary:   { main: colors.red, dark: colors.redDark, contrastText: '#fff' },
    secondary: { main: colors.navy, contrastText: '#fff' },
    info:      { main: colors.teal, contrastText: '#fff' },
    warning:   { main: colors.gold, contrastText: colors.charcoal },
    success:   { main: colors.green, contrastText: '#fff' },
    error:     { main: colors.error, contrastText: '#fff' },
    text:      { primary: colors.charcoal, secondary: colors.grayText },
    background:{ default: colors.grayBg, paper: '#fff' },
    divider:   colors.divider,
  },
  typography: {
    fontFamily: 'var(--font-open-sans), system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    h1: { fontWeight: 800, fontSize: '2rem', lineHeight: 1.15, '@media (min-width:900px)': { fontSize: '2.75rem' } },
    h2: { fontWeight: 800, fontSize: '1.5rem', lineHeight: 1.2, '@media (min-width:900px)': { fontSize: '2rem' } },
    h3: { fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.25 },
    body1: { fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontSize: '0.875rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 700, fontSize: '1rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':focus-visible': { outline: `3px solid ${colors.navy}`, outlineOffset: '2px' },
        '.on-dark :focus-visible': { outlineColor: '#fff' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: radius.pill, minHeight: 48, paddingInline: 24 } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: radius.md },
        notchedOutline: { borderWidth: 2, borderColor: colors.border },
      },
    },
    MuiChip:   { styleOverrides: { root: { borderRadius: radius.pill, fontWeight: 600 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: radius.block } } },
    MuiPaper:  { defaultProps: { elevation: 0 } },
  },
});
```

`Block` sets the background and text color from its tone, sets the `on-dark` class for dark tones (so the focus ring turns white), applies `radius.block`, and uses the padding from 4.3.

## 12. Verification
- A small **style guide page** (hidden from production, or marked `noindex`) shows tokens, type scale, every block tone and every themed component in all states, so contrast and focus can be checked by eye and by axe.
- A **contrast unit test** reads `tokens.ts` and asserts every approved pairing in 2.2 meets its ratio, so a palette change can't silently break AA.
- axe in Playwright against each page, and a manual keyboard and VoiceOver pass.
- Check at 320 px width and at 200% zoom.
- Track the **initial JavaScript size** against a budget set in M0, since MUI and Emotion add weight. (Proposed budget: under 250 KB gzipped for the first load of the event page. Adjust after measuring.)

## 13. Open Items
1. **Confirm the palette.** The values are proposals. The strongest levers are the red shade, how many accent colors (gold, teal, navy) to keep, and the block assignments in 2.5.
2. **Dark mode:** not in v1. The theme uses CSS variables, so it can be added later.
3. **App name and logo:** a working title and no logo for now. Don't use a CVS-style mark.
4. **Tab placement** (top vs. bottom) is left to implementation, subject to section 6.1.
5. **Brand tokens:** if you have official tokens you're authorized to use, supply them and I'll swap `tokens.ts` and recheck the contrast table.
