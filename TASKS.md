# Task List: Family Event Planner

| | |
|---|---|
| **Status** | In progress |
| **Inputs** | `PRD.md` v0.4, `ARCHITECTURE.md` v0.3, `DESIGN_SYSTEM.md` v0.1 |
| **Last updated** | 2026-12-10 |

Work top to bottom. Mark each box `[x]` when its acceptance check passes. Rules and their tests ship in the same milestone as the feature that uses them (ARCHITECTURE section 12).

**Standing decisions:** database admin list (ARCHITECTURE 2.1), Blaze project created by the developer before first deploy (2.2), link format `/e/?id=<uuid>` (2.3), palette as in `DESIGN_SYSTEM.md`.

**Conventions:** TypeScript strict. All hex values live only in `theme/tokens.ts`. All input limits live only in `lib/limits.ts`. Times are stored as UTC epoch ms and shown in `America/Denver`.

---

## M0: Setup

- [x] **M0.1** Scaffold Next.js (App Router, TypeScript, ESLint) in the project root with `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`. Check: `npm run build` produces `out/`.
- [x] **M0.2** Install and pin exact versions: `@mui/material`, `@emotion/react`, `@emotion/styled`, `@mui/material-nextjs`, `@mui/icons-material`, `firebase`, `zod`, `luxon`, `qrcode`. Check: versions pinned without `^`.
- [x] **M0.3** Install dev tools: `vitest`, `@playwright/test`, `@axe-core/playwright`, `firebase-tools`, `@firebase/rules-unit-testing`. Check: each runs with `--version` or `--help`.
- [x] **M0.4** `theme/tokens.ts` with every color, radius and font token from `DESIGN_SYSTEM.md` sections 2 and 4. Check: values match the palette table exactly.
- [x] **M0.5** `theme/theme.ts` from the sketch in `DESIGN_SYSTEM.md` 11.4, with `cssVariables: true`. Check: MUI theme renders.
- [x] **M0.6** `theme/Block.tsx` with tones `red | charcoal | navy | teal | gold | tint | paper`. Dark tones switch the focus ring to white (DESIGN_SYSTEM 2.4). Check: unit test for each tone's text color.
- [x] **M0.7** Root `app/layout.tsx`: Open Sans via `next/font/google` (variable `--font-open-sans`), `AppRouterCacheProvider` (confirm the import path for the installed MUI and Next versions), `ThemeProvider`, `CssBaseline`. Check: styles and font files appear in `out/`.
- [ ] **M0.8** `lib/limits.ts`: every limit from PRD section 9. Check: unit test asserts the values.
- [x] **M0.9** Contrast test: reads `theme/tokens.ts`, asserts every pairing in DESIGN_SYSTEM 2.2 meets WCAG AA (4.5:1 text, 3:1 UI). Check: test passes.
- [ ] **M0.10** Style guide page at `/styleguide/` (marked `noindex`, excluded from any production link). Shows tokens, type scale, every Block tone and themed components. Check: renders at 360 px.
- [x] **M0.11** Firebase emulator config `firebase.json`: Auth, Database and Storage emulators, plus Hosting headers from ARCHITECTURE 9.3. Check: `firebase emulators:start` boots.
- [ ] **M0.12** `lib/firebase/client.ts`: app, auth, database and storage singletons from `NEXT_PUBLIC_*` variables. Connects to emulators when `NEXT_PUBLIC_USE_EMULATORS=true`. Check: unit test for emulator switching.
- [x] **M0.13** `.env.example` listing every variable from ARCHITECTURE Appendix A. Check: no real values committed.
- [x] **M0.14** Scripts in `package.json`: `dev`, `build`, `test` (unit), `test:rules`, `test:e2e`, `lint`. Check: each runs.
- [x] **M0.15** `.gitignore` for `node_modules`, `out`, `.next`, emulator data, `.env*.local`. Check: file exists.

## M1: Identity and rules foundation (FR-019, FR-020, FR-021, FR-024)

- [ ] **M1.1** `lib/auth/AuthProvider.tsx`: signs in anonymously if no user, exposes `uid` and `authReady`. The UI waits for `authReady`. Check: unit test with a mocked auth module.
- [ ] **M1.2** `isAdmin` in `AuthProvider`: reads `admins/{uid}` once `authReady` and listens for changes. Check: unit test for true, false and not-yet-loaded states.
- [ ] **M1.3** `/admin/` page: shows the user's ID with a copy button and the status ("You're the organizer" or "Not an organizer"). Non-organizers see only the ID panel. Check: E2E on emulators for both states.
- [x] **M1.4** `database.rules.json` from ARCHITECTURE Appendix B.1 (`admins` node, `eventIndex`, `events`). Check: rules file deploys to the emulator with no errors.
- [x] **M1.5** `storage.rules` from ARCHITECTURE Appendix B.2. Check: rules file deploys to the emulator with no errors.
- [x] **M1.6** `firebase.json` rules wiring. Check: `firebase deploy --only database,storage --dry-run` succeeds (no real project needed; see M7.6).
- [x] **M1.7** Rules test harness with `@firebase/rules-unit-testing` against the emulator. Three identities: unauthenticated, attendee, organizer (listed in `admins`). Check: harness runs in `npm run test:rules`.
- [x] **M1.8** Rules tests, unauthenticated: every read and write is denied, on `events`, `eventIndex`, `admins` and `storage`. Check: all pass.
- [x] **M1.9** Rules tests, enumeration and admin list: attendee cannot read `/events` or `/eventIndex`. Attendee reads `admins/{own}` (empty) and cannot read another ID. Nobody but the emulator admin can write `admins`. Check: all pass.
- [x] **M1.10** Rules tests, organizer: can read `eventIndex` and write `events` and `eventIndex`. Check: all pass.
- [x] **M1.11** Rules tests, storage: attendee cannot list. Cover is create-only (update and delete denied). Non-image and oversized files denied. Post photo under another user's uid denied. Check: all pass.
- [ ] **M1.12** Unit test: `lib/auth` and the admin status logic. Check: passes.

## M2: Events (FR-001, FR-002, FR-004, FR-022)

- [ ] **M2.1** `lib/time.ts`: convert a Denver wall-time to UTC ms and format for display with the zone label. Unit tests cover DST start and end (America/Denver). Check: all pass.
- [ ] **M2.2** `lib/types.ts` and Zod schemas for event details, built from `lib/limits.ts`. Check: unit tests for valid and invalid inputs.
- [ ] **M2.3** `lib/images.ts`: pick, decode with EXIF orientation, resize, strip metadata, encode JPEG. Check: unit test on a sample image with EXIF orientation set.
- [ ] **M2.4** Create-event flow (`/admin/new/`): organizer-only form, UUID via `crypto.randomUUID()`, optional cover upload to `events/{id}/cover/`, one multi-path `update()` writing `events/{id}/details` and `eventIndex/{id}`. Check: E2E creates an event as organizer.
- [ ] **M2.5** Event page (`/e/?id=`): reads `id` in a client component inside `<Suspense>`. Shows "Event not found" when `details` is missing. Check: E2E for found and not-found.
- [ ] **M2.6** Event header block (red): title, date and time with MST or MDT label, location, cover photo block. Check: visual check at 360 px and axe passes.
- [ ] **M2.7** Edit-event flow (`/e/edit/?id=`): organizer only. Replace or remove the cover. Check: E2E.
- [ ] **M2.8** Delete-event flow: organizer only, confirmation dialog, one atomic `update()` that nulls `events/{id}` and `eventIndex/{id}`, then a best-effort delete of the cover file. Check: E2E, and the event is gone from `/e/?id=`.
- [ ] **M2.9** Organizer event list on `/admin/`: reads `eventIndex` and opens any event. Check: E2E.
- [ ] **M2.10** Landing page `/`: one red block, no event list. Check: E2E.

## M3: RSVP and headcount (FR-003, FR-023, FR-005 headcount)

- [ ] **M3.1** Display-name prompt (`NamePrompt`): asks on first participation, stores in `localStorage` (`famplan.displayName`) inside try/catch, lets the user change it. Check: unit test, including storage unavailable.
- [ ] **M3.2** RSVP block: Attending or Not Attending pill toggle, headcount stepper (default 1, 1 to 999), save. Writes `rsvps/{uid}`. Check: E2E.
- [ ] **M3.3** RSVP list: "Who's coming", showing name, status and headcount. Check: E2E with two users.
- [ ] **M3.4** `lib/stats.ts` headcount functions: total attending headcount, attending count, not-attending count. Check: unit tests.
- [ ] **M3.5** Stats block (charcoal) with the `stat` style and a polite live region. Check: updates when a second user RSVPs.
- [ ] **M3.6** Rules tests for RSVPs: owner writes own, cannot write others', organizer can change any, rejects headcount 0, 1000 and decimals. Check: all pass.

## M4: Potluck (FR-007, FR-008, FR-009, FR-010, FR-005 potluck)

- [ ] **M4.1** Organizer creates, edits and removes suggested items with a quantity. Writes `potluckItems/{id}`. Check: E2E.
- [ ] **M4.2** Sign-up: attendee claims an item with a quantity (default 1). Multiple claims allowed, never blocked. Writes `potluckClaims/{id}`. Check: E2E with two users, both claims shown.
- [ ] **M4.3** Custom item: attendee adds an item with `isCustom: true`. Check: E2E.
- [ ] **M4.4** Edit and remove own claims and custom items; organizer edits or removes any. Check: E2E.
- [ ] **M4.5** `lib/stats.ts` potluck coverage: per-item claimed sum and status (`unclaimed`, `partial`, `covered`, `over`), overall still-needed list. Check: unit tests.
- [ ] **M4.6** Potluck UI: gold header block, white item cards, status chips with icon and text, "I'll bring this" pill button, "Plenty so far" for over-covered items. Check: axe passes, visual check.
- [ ] **M4.7** Coverage summary in the Overview stats block ("3 of 5 covered"). Check: E2E.
- [ ] **M4.8** Rules tests for potluck: suggested items are organizer-only, custom items are creator-owned, claims are owner-only, delete of a custom item removes its claims in one update. Check: all pass.

## M5: Feed (FR-011, FR-012, FR-013, FR-014)

- [ ] **M5.1** Message composer (blue-tint block): text up to 5,000 characters, live counter near the limit. Writes `posts/{id}` with `type: 'message'`. Check: E2E.
- [ ] **M5.2** Photo composer: pick, process into thumbnail (about 640 px) and full (about 2048 px) renditions, upload both to `events/{id}/posts/{uid}/`, then write the post. No post is written if an upload fails. Check: E2E with a large sample image.
- [ ] **M5.3** Feed: newest first, `orderByKey().limitToLast(50)`, "Load older" with `endBefore`. Photos use thumbnails, lazy loading, explicit width and height. Check: E2E ordering.
- [ ] **M5.4** Lightbox for the full photo: a MUI Dialog with a close button and keyboard support. Check: axe passes.
- [ ] **M5.5** Edit own message text; delete own message or photo (database node first, then storage file). Organizer can delete any. Check: E2E.
- [ ] **M5.6** Rules tests for posts: owner-only writes, text or photo per type, photo paths must sit under the owner's uid, organizer can delete any. Check: all pass.
- [ ] **M5.7** Rules tests for storage post photos: owner can create and delete own files, nobody can list. Check: all pass.

## M6: Polls (FR-015, FR-016, FR-017, FR-018)

- [ ] **M6.1** Create poll: question (up to 300 characters) and 2 to 20 options. Writes `polls/{id}` and `options`. Check: E2E.
- [ ] **M6.2** Vote: unlimited votes. Writes `votes/{pollId}/{voteId}`. Check: E2E, the same user votes twice and both show.
- [ ] **M6.3** Remove own vote. Check: E2E.
- [ ] **M6.4** Results: a full-width option button with a result bar and count, the leader is marked with text and an icon. Live updates. Check: E2E and axe.
- [ ] **M6.5** Edit own poll question and options, or delete own poll (which also deletes its votes in one update). Organizer can modify any. Check: E2E.
- [ ] **M6.6** Rules tests for polls and votes: 2-option minimum, option text limits, votes must reference an existing option, creators manage their own polls, unlimited votes allowed per user. Check: all pass.

## M7: Share, polish and hardening (FR-006, NFR-001 to NFR-007)

- [ ] **M7.1** Share block (navy): copy-link button with a clipboard fallback, and the QR code in a Dialog (`qrcode` SVG, `role="img"`, `aria-label`, URL shown as text). Check: E2E copies the link, and the QR decodes to the URL.
- [ ] **M7.2** Web Share button where `navigator.share` exists. Check: hidden where it doesn't.
- [ ] **M7.3** `ConnectionBanner` driven by `.info/connected`. Check: E2E with the emulator offline.
- [ ] **M7.4** Hosting headers from ARCHITECTURE 9.3 in `firebase.json`, and `public/robots.txt` disallowing all. Check: headers present in the served response.
- [ ] **M7.5** Content Security Policy in `firebase.json`, limited to the app origin and Firebase endpoints. Allows `style-src 'unsafe-inline'` for Emotion. Check: no CSP violations in an E2E run.
- [ ] **M7.6** `firebase.json` deploy targets for Hosting, Database and Storage, documented for the first real deploy. Check: `firebase deploy --dry-run` if a project is set; otherwise documented.
- [ ] **M7.7** Accessibility pass: axe on every page and state at 360 px. Keyboard-only run through every flow. Check: zero serious or critical violations.
- [ ] **M7.8** Performance pass: throttled mobile profile, image load p95 under 2 seconds, initial JS within the budget set in M0. Check: numbers recorded in this file.
- [ ] **M7.9** Mobile pass at 320 px and at 200% zoom with no horizontal scroll. Check: E2E screenshots reviewed.
- [ ] **M7.10** Full E2E run on emulators, all user flows from ARCHITECTURE section 8. Check: all pass.
- [ ] **M7.11** README with setup, emulator run, test commands, and the manual organizer setup from ARCHITECTURE Appendix C. Check: a clean clone can follow it.
- [ ] **M7.12** Production deploy checklist (Blaze project, `us-central1`, budget alert, env values, rules deploy, organizer ID added in the console, Storage cleanup note). Check: documented, and run by the developer.

---

## Progress log

| Date | Task | Note |
|---|---|---|
| 2026-12-10 | M0.1 to M0.7, M0.9, M0.11, M0.13 to M0.15 | Next.js 16.5 static export, MUI 9.6 theme, Open Sans self-hosted. `npm run build` passes and `out/` has fonts and inline styles. `cacheComponents` removed (not supported with static export). |
| 2026-12-10 | M1.4 to M1.11 | Rules written from ARCHITECTURE Appendix B with the `admins` list. 44 of 44 rules tests pass on the emulators. Cover uploads are denied when a file exists (`resource == null`). |
| 2026-12-10 | Environment | Emulator ports moved to 9500 (database), 9600 (storage), 9900 (auth), 5050 (hosting), 4100 (UI). Port 9000 is held by another process on this machine, which was not touched. |
| 2026-12-10 | Environment | `firebase-tools` pinned to 14.27.0. Version 15 needs JDK 21, and this machine only has JDK 11. |
| 2026-12-10 | Rules finding | Realtime Database rules have no `numChildren()`. The 2 to 20 poll-option limit is enforced in the client (`lib/limits.ts`), and each option's `order` is bounded to 0 to 19 in rules. |
| 2026-12-10 | Storage finding | Covers are create-only. Storage rules don't apply overwrites through a plain `allow create`, so `resource == null` is required. |
| 2026-12-10 | Deploy | Database rules released to famplan-2026. Storage rules released after Storage was enabled. Live checks: anonymous list and upload are denied (403). |
| 2026-12-10 | M2 (events) | Create, view, edit, delete, organizer list and not-found handling built. Full flow passed on the emulators in Chrome at 360 px, with no page errors. |
| 2026-12-10 | M3 (RSVP) | Attending or not attending, headcount 1 to 999, remembered name, remove reply, who's coming list, headcount stats. Rules tests pass. Checked with three users on the emulators. |
| 2026-12-10 | M4 (potluck) | Suggested and custom dishes, sign-ups in any quantity, edit and remove own, organizer edits any, coverage stats. 18 rules tests added and passing. Checked on the emulators with three users. |
| 2026-12-10 | Test totals | Unit 76 of 76. Rules 62 of 62. Lint, typecheck and production build clean. |
| 2026-12-10 | M5 (feed) | Composer for messages and photos, newest first, Load older, lightbox, edit own messages, delete own posts, organizer moderation. Photos are resized on the device into a thumbnail and a full image. A failed upload writes no post. |
| 2026-12-10 | M6 (polls) | Create polls with 2 to 20 options, unlimited votes, live results with a leader, remove one vote, edit (votes stay with their options), delete with its votes. |
| 2026-12-10 | Rules | 81 of 81 pass, including feed and poll cases. Found and fixed: the SDK rejects undefined values before the rules run. Limit: the rules can't count poll options, so the 2 to 20 limit is enforced in the app. |
| 2026-12-10 | Browser | Feed and polls checked with three users on the emulators: ordering, photo and lightbox, permissions, live votes, moderation. |
| 2026-12-10 | Open items | M0.8, M0.10, M0.12, M1.1 to M1.3 and M1.12 are partly done. Still needed: a limits unit test, the style guide page, an emulator-switch test, and an auth unit test with mocks, plus the `/admin/` E2E. |
