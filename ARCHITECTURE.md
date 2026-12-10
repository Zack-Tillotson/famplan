# System Architecture: Family Event Planner

| | |
|---|---|
| **Status** | Draft v0.3 (decisions recorded, ready to build) |
| **Phase** | Architecture / system design |
| **Inputs** | `PRD.md` v0.4, `DESIGN_SYSTEM.md` v0.1 |
| **Last updated** | 2026-12-10 |
| **Next artifact** | Task list (markdown), derived from section 12 |

## 1. Purpose and Scope

This document turns the PRD into a buildable design. It fixes the structure of the app, the data model, the security rules, the deployment setup and the build order. It is detailed enough to generate a task list from, and it doesn't repeat the PRD's requirements. Requirement IDs (FR-xxx, NFR-xxx) refer to `PRD.md`.

Fixed constraints from the PRD: Next.js static SPA, Firebase Anonymous Auth, Realtime Database, Cloud Storage, no server runtime, mobile-first, WCAG AA.

## 2. Decisions Needing Your Sign-Off

**Decisions (2026-12-10):** 2.1 the organizer list lives in the database, as the PRD specifies. 2.2 you create the Blaze project before the first deploy, and the build runs on emulators until then. 2.3 the link format is `/e/?id=<uuid>`. The palette in `DESIGN_SYSTEM.md` is used as proposed. The defaults in section 13 stand.

### 2.1 Organizer identity: database admin list (decided, as in the PRD)
Organizer IDs are entered by hand into an `admins` node in the Realtime Database. **Storage security rules can't read the Realtime Database**, so Storage can't tell the organizer from anyone else. The rules are written around that:
- **Cover photo:** files are create-only and never overwritten. The database decides which file is the cover, and only the organizer can write that. A visitor who uploads a file under the cover path changes nothing visible.
- **Moderation:** the organizer can remove any post or cover in the database, so it disappears from the app. The file stays in Storage until someone deletes it in the Firebase console. Storage listing is blocked, so nobody can browse orphaned files.
- **Cleanup:** the app deletes only files its user owns. Deleting an event removes its database data, and the organizer removes any leftover files in the console.

**How it works:** the organizer's anonymous user ID is added by hand as `admins/{uid}: true` in the Realtime Database, through the Firebase console. Database rules check it with `root.child('admins').child(auth.uid).val() === true`. The organizer can read only their own entry, so the app can show their status. Clients can't write to `admins`. There's no organizer UI and no script, and there's one organizer.

| Area | Effect of the database list |
|---|---|
| Database rules | Full support |
| Storage rules | Can't check organizer status (see the consequences above) |
| Cover photo locked to the organizer | Yes, because the database controls which file is the cover |
| Organizer deletes others' files in Storage | No. Removed from the app, and the file needs console cleanup |
| Organizer changes | Take effect on the next read. No token refresh needed |

The PRD stays as written.

### 2.2 Billing: Cloud Storage needs the Blaze plan
Per Firebase's docs, Cloud Storage for Firebase has required the pay-as-you-go **Blaze** plan since 2026-02-03, even for free-tier usage. That means a billing account (a card) on the project. Free usage still applies, in the US regions (`us-central1`, `us-east1`, `us-west1`) the new buckets use. Plan: create the project in **`us-central1`** and set a **budget alert**. Budget alerts notify you but don't cap spending. Please re-check the current terms when creating the project.

### 2.3 Event link format: `/e/?id=<uuid>`
A static export can't pre-build a page for event IDs that don't exist yet, and Next.js static export doesn't support dynamic routes without `generateStaticParams`. The event ID therefore goes in a **query parameter** on a single static page, for example `https://<host>/e/?id=3f1c…`. This is the link members share and the QR code encodes.

## 3. Architecture Overview

```mermaid
flowchart LR
  subgraph Browser["Browser (phone-first): Next.js static SPA"]
    UI["React UI"]
    IMG["Image pipeline: resize and compress"]
    SDK["Firebase JS SDK"]
  end
  subgraph Firebase["Firebase project (Blaze, us-central1)"]
    HOST["Hosting: static files and headers"]
    AUTH["Authentication: anonymous"]
    RTDB[("Realtime Database + rules")]
    STOR[("Cloud Storage + rules")]
  end
  CONSOLE["Firebase console (organizer list, set by hand)"]

  HOST -->|serves HTML, JS, CSS| Browser
  UI --> IMG
  UI --> SDK
  SDK -->|signInAnonymously| AUTH
  SDK <-->|live listeners and writes| RTDB
  SDK -->|upload and download| STOR
  CONSOLE -.->|admins node| RTDB
```

**Shape of the system:**
- There is **no backend code**. The browser talks directly to Firebase, and Firebase security rules are the entire authorization layer.
- Hosting serves static files from a CDN. All logic runs in the browser.
- The Realtime Database pushes live updates, which is how the stats and poll results stay current.

## 4. Technology Stack

Versions: use the latest stable releases at project start and pin exact versions in `package.json`.

| Concern | Choice | Notes |
|---|---|---|
| Framework | **Next.js** (App Router) with `output: 'export'` | Client components only for app logic. No server features. |
| Language | TypeScript | Strict mode. |
| UI | **Material UI (MUI)** on React, with a custom theme | Brand tokens, shape and typography in `theme/`. See `DESIGN_SYSTEM.md`. |
| Styling engine | Emotion (`@emotion/react`, `@emotion/styled`), via `@mui/material-nextjs` | Styles are extracted into the static HTML by `AppRouterCacheProvider`. |
| Icons | `@mui/icons-material` (Rounded variants, imported per icon) | Icons always sit next to text. |
| Font | **Open Sans** via `next/font/google` | Self-hosted at build time, so the browser makes no requests to Google. |
| Accessible components | MUI's built-in ARIA and focus handling | Dialogs, tabs and snackbars come from MUI. Themed components are checked with axe. |
| Firebase | Firebase JS SDK (modular): `auth`, `database`, `storage` | Tree-shaken imports. |
| Validation | Zod | One schema per entity, built from shared limit constants. |
| Dates and time | Luxon | Wall-time to UTC conversion in `America/Denver`. |
| QR code | `qrcode` (client-side SVG output) | No network calls. |
| Unit tests | Vitest | |
| Rules tests | Firebase Emulator Suite + `@firebase/rules-unit-testing` | |
| E2E and a11y | Playwright + `@axe-core/playwright` | Run against the emulators. |
| Hosting | Firebase Hosting | Custom domain optional. |
| Organizer list | Edited by hand in the Firebase console | No admin tooling, scripts or service keys in the repo. |

**Not used, on purpose:** Cloud Functions (the constraints say no server runtime, and they add cost and moving parts), Firestore, third-party analytics (privacy: URLs contain the access secret), and `next/image` optimization (unavailable in a static export, so images are processed on the device).

## 5. Frontend Architecture

### 5.1 Routes

Static export with `trailingSlash: true`, so each route is an `index.html` file.

| Route | Purpose | Who |
|---|---|---|
| `/` | Minimal landing page: "Open the link you were given." Never lists events. | Everyone |
| `/e/?id=<uuid>` | The event page (all attendee features). Organizer controls appear for the organizer. | Anyone with the link |
| `/e/edit/?id=<uuid>` | Edit event form | Organizer |
| `/admin/` | Event list (reads `eventIndex`), "New event" button, and a panel showing the user's ID and admin status | Organizer. For others it shows only their ID and "not an organizer". |
| `/admin/new/` | Create event form | Organizer |

Notes:
- The event page reads `id` from the query string inside a client component wrapped in `<Suspense>`. An invalid or missing ID shows a friendly "Event not found" page.
- Route guards are a convenience only. Rules do the real enforcement.
- Static export doesn't support Next.js `headers()` or redirects, so security headers are set in Firebase Hosting (section 9).

### 5.2 Event page structure (mobile-first)

A single page with four sections. On a phone these are tabs (a proper `tablist`); on wider screens they can sit side by side.

| Section | Contents | Requirements |
|---|---|---|
| **Overview** | Cover photo, title, date and time (Mountain Time), location, description, RSVP control, **stats**, who has RSVP'd, share (copy link and QR) | FR-002, 003, 005, 006 |
| **Potluck** | Items with needed vs. claimed, sign-up, add custom item | FR-007 to 010 |
| **Feed** | Composer (message or photo), newest-first feed | FR-011 to 014 |
| **Polls** | Create poll, vote, results | FR-015 to 018 |

### 5.3 Code layout

```
app/
  layout.tsx            root layout: font, AppRouterCacheProvider, ThemeProvider, AuthProvider
  page.tsx              landing
  e/page.tsx            event page
  e/edit/page.tsx       edit event (organizer)
  admin/page.tsx        organizer event list and ID panel
  admin/new/page.tsx    create event (organizer)
components/             EventHeader, StatsBar, RsvpPanel, PotluckList, Feed,
                        Composer, PollCard, ShareDialog, NamePrompt,
                        ConfirmDialog, ConnectionBanner, ...
theme/                  tokens.ts (the only file with hex values), theme.ts, Block.tsx
lib/
  firebase/client.ts    app, auth, database, storage singletons (from env vars)
  auth/AuthProvider.tsx anonymous sign-in, isAdmin (reads admins/{uid})
  db/                   typed refs and mutations: events, rsvps, potluck, posts, polls
  hooks/                useDbValue (onValue wrapper), useEventId, useDisplayName
  stats.ts              pure functions: headcount and potluck coverage
  time.ts               Denver time conversion and formatting
  images.ts             resize and compress pipeline, upload helpers
  limits.ts             input limits (single source for Zod schemas and docs)
  types.ts              entity types
firebase/               database.rules.json, storage.rules, firebase.json
tests/                  rules/, unit/, e2e/
```

### 5.4 Auth and identity (FR-019, FR-023, FR-024)

1. `AuthProvider` listens to `onAuthStateChanged`. If there is no user, it calls `signInAnonymously()`. The SDK persists the session in the browser, so the same device keeps the same user ID.
2. The UI waits for "auth ready" before any database or storage call. This prevents permission errors on first load.
3. `isAdmin` is true when `admins/{uid}` in the database equals `true`. Rules restrict that path so a client can read only its own entry. Changes take effect on the next read, with no token refresh.
4. The display name lives in `localStorage` (`famplan.displayName`) and is stored with each entry the user creates. Names are a snapshot: changing your name later doesn't rewrite older entries.

### 5.5 Data access layer
- Components don't call the Firebase SDK directly. They use hooks (`useDbValue`) and mutation functions in `lib/db/`.
- `useDbValue(path)` wraps `onValue`, returns `{ data, loading, error }`, and unsubscribes on unmount.
- Each section subscribes only to its own nodes (section 6.3). The Overview needs `details`, `rsvps`, `potluckItems` and `potluckClaims` for the stats.
- Multi-node changes use a single `update()` with multiple paths, so they succeed or fail together (for example, creating an event and its index entry).
- A `ConnectionBanner` shows when the app is offline, using `.info/connected`. The web SDK has no offline write persistence, so writes are not queued across reloads.

### 5.6 Image pipeline (NFR-002, FR-001, FR-012)
All processing happens in the browser, since there is no server:
1. The user picks a file (`<input type="file" accept="image/*">`). Selection is limited to 25 MB. On iOS, this input normally hands the app a JPEG even for HEIC photos.
2. The image is decoded with `createImageBitmap(file, { imageOrientation: 'from-image' })`, so EXIF rotation is respected. Drawing to a canvas also **strips EXIF metadata** (including GPS location), which is a privacy benefit.
3. Renditions are produced as JPEG (WebP where supported):
   - **Posts:** a *thumbnail* (about 640 px long edge) for the feed and a *full* version (about 2048 px) for the lightbox.
   - **Cover photo:** one version (about 1600 px).
4. Uploads use `uploadBytesResumable` with `cacheControl: 'public,max-age=31536000,immutable'` (file names are unique, so caching is safe) and show progress.
5. After upload, `getDownloadURL()` is stored with the storage path in the database.

The feed uses the thumbnails, with `loading="lazy"` and explicit width and height to avoid layout shift.

### 5.7 Time handling (FR-001)
- Inputs: native `<input type="date">` and `<input type="time">` (mobile-friendly and accessible).
- The wall-time entered is interpreted in `America/Denver` with Luxon and stored as **UTC epoch milliseconds** (`startsAt`).
- Display formats `startsAt` with `Intl.DateTimeFormat` using `timeZone: 'America/Denver'` and `timeZoneName: 'short'`, so it shows MST or MDT correctly.

### 5.8 Share and QR (FR-006)
- Link: `${location.origin}/e/?id=${eventId}`.
- **Copy link** uses `navigator.clipboard` with a fallback. On phones, the Web Share API (`navigator.share`) can be offered as an extra.
- **QR code** is generated in the browser as SVG and shown in a dialog large enough to scan from another phone. It has `role="img"`, an `aria-label`, and the URL as visible text.

### 5.9 Accessibility and mobile-first (NFR-005, NFR-006)
- Design at 360 px width first, then scale up with MUI breakpoints (`sm`, `md`, `lg`).
- Semantic HTML, logical heading order, labeled form fields, visible focus, and a minimum 44 px touch target.
- Color tokens chosen to meet 4.5:1 text contrast (3:1 for large text and UI components). Statuses (such as "covered" or "over") use text and an icon, never color alone.
- Live-updating stats and poll counts are in `aria-live="polite"` regions, updated sparingly so screen readers aren't flooded.
- Dialogs and tabs are MUI components, which handle focus trapping and Escape. Brand overrides keep the focus ring visible (`DESIGN_SYSTEM.md` section 2.4). Respect `prefers-reduced-motion`.
- Verification: automated axe checks in Playwright plus a manual VoiceOver pass on iPhone.

### 5.10 Stats (FR-005)
Pure functions in `lib/stats.ts`, computed in the browser from live data and unit-tested:
- **Headcount:** `sum(headcount)` over RSVPs with `status === 'attending'`, plus the counts of attending and not-attending responses.
- **Potluck coverage, per item:** `claimed = sum(quantity)` of claims for the item. For items with a `quantityNeeded`, status is `unclaimed` (0 claimed), `partial` (below needed), `covered` (equal) or `over` (above). Custom items have no needed quantity, so they show only "N signed up".
- **Overall:** which suggested items are still unclaimed or partial.

## 6. Data Architecture (Realtime Database)

### 6.1 Principles
- **Rules cascade.** A `.read` or `.write` grant on a parent can't be taken back on a child. The layout is built around this: there is **no read grant at `/events`**, so nobody can list events. Read is granted only at `/events/$eventId`, so you must already know an ID.
- **Separate light index for the organizer.** Reading `/events` would download every event's full content, so the organizer lists events from `/eventIndex`, which holds just title and date.
- **Flat, keyed entries.** Entries are separate nodes with their own owner (`uid`), so rules can check ownership per entry.
- **Push IDs for ordering.** `push()` keys sort chronologically, so the feed needs no extra index (`orderByKey().limitToLast(n)`).
- **Server timestamps.** `createdAt` and `updatedAt` use `ServerValue.TIMESTAMP`, and rules require `now`.

### 6.2 Tree

```
/admins/{uid}                                  true for the organizer, set by hand

/eventIndex/{eventId}                         organizer-only list
    title, startsAt, createdAt

/events/{eventId}/
    details/
        title, startsAt, location, description,
        cover/ { path, url }                   (optional)
        createdAt, updatedAt
    rsvps/{uid}/                               one RSVP per user (key = uid)
        name, status ('attending'|'not_attending'), headcount, updatedAt
    potluckItems/{itemId}/
        name, quantityNeeded (organizer items only),
        isCustom (bool), createdBy (uid), createdAt
    potluckClaims/{claimId}/
        uid, name, itemId, quantity, createdAt, updatedAt
    posts/{postId}/
        uid, name, type ('message'|'photo'), createdAt, updatedAt
        text                                   (messages)
        photo/ { thumbPath, thumbUrl, fullPath, fullUrl, width, height }   (photos)
    polls/{pollId}/
        uid, name, question, createdAt
        options/{optionId}/ { text, order }
    votes/{pollId}/{voteId}/
        uid, optionId, createdAt
```

Key points:
- **RSVPs are keyed by user ID**, so setting one is naturally idempotent (one per user) and the owner is the key.
- **Custom potluck items (FR-009)** are items with `isCustom: true`, created by an attendee, with no `quantityNeeded`. Other people can sign up for them like any item. The creator's own sign-up is a normal claim.
- **Votes are individual entries.** The PRD allows unlimited voting, so a vote is created or removed, never counted in a shared counter. Results are tallied in the browser.
- **Options removed from a poll** leave their votes in place, and the UI ignores votes for options that no longer exist. They are cleaned up when the poll is deleted.
- **Deleting a poll or custom item** removes its dependent nodes in one atomic `update()`. Rules allow the poll's or item's creator to delete the votes and claims attached to it (see Appendix B).

### 6.3 Subscriptions

| Section | Listeners |
|---|---|
| Overview | `details`, `rsvps`, `potluckItems`, `potluckClaims` (the last two feed the stats) |
| Potluck | `potluckItems`, `potluckClaims` |
| Feed | `posts` limited to the newest 50 (`orderByKey().limitToLast(50)`), reversed for newest-first. "Load older" fetches earlier pages once with `endBefore(oldestKey)`. |
| Polls | `polls`, `votes` |

For a family-sized event, this is small. Photos are stored as URLs, never as database data.

### 6.4 Storage layout

```
events/{eventId}/cover/{fileName}                  organizer only
events/{eventId}/posts/{uid}/{postId}_thumb.jpg    owner = uid in path
events/{eventId}/posts/{uid}/{postId}_full.jpg
```

Putting the owner's user ID in the path lets Storage rules enforce ownership without a database lookup.

## 7. Security Architecture

### 7.1 Layers

| Layer | Mechanism | Covers |
|---|---|---|
| Authentication | Anonymous sign-in required for every read or write | NFR-003, FR-019 |
| Organizer authorization | `admins/{uid}` in the database, checked by database rules. Storage can't check it (see 2.1). | FR-021 |
| Event privacy | Unguessable UUID, **no read grant at `/events`** | FR-020, NFR-004 |
| Ownership | Every entry stores `uid`. Rules allow create, update and delete only by the owner (or an admin). | FR-024 |
| Input validation | `.validate` rules enforce types, lengths and enums (the limits in PRD section 9) | NFR-003 |
| Transport and browser | HTTPS, response headers (section 9) | NFR-004 |

Rule drafts are in Appendix B.

### 7.2 How each PRD security statement is enforced

| Statement | Enforcement |
|---|---|
| Only the organizer creates, edits or deletes events | `.write` on `/events/$eventId` and `/eventIndex/$eventId` requires `admins/{uid}` to be `true` |
| Nobody else can list events | No `.read` on `/events`. `/eventIndex` is admin-only. |
| Anyone with the link can read the event and participate | `.read` on `/events/$eventId` requires only `auth != null` |
| Attendees manage only their own entries | Per-entry `.write` checks `data.uid` and `newData.uid` against `auth.uid` |
| Organizer can modify anything | The `.write` grant on `/events/$eventId` cascades to every child |
| Writes to a nonexistent event are rejected | Child rules require `events/$eventId/details` to exist (only the organizer can create it) |
| Photos | Storage `get` for authenticated users only. **No `list`.** Covers are create-only. Owners can delete their own photos. |

### 7.3 Limitations to understand
- **Photo URLs are bearer links.** `getDownloadURL()` returns a URL containing a token. Whoever holds the URL can load the image without signing in, and the Storage rules aren't consulted for that fetch. The URLs live only inside the event data, which is protected by the link, so this fits the "link is the secret" model (NFR-004). The alternative, requiring an authenticated fetch for every image, would defeat browser caching and `<img>` tags. Deleting the file invalidates its URL.
- **Storage rules can't check whether an event exists** (they can't read the database). An authenticated user could upload files under a made-up event ID. Mitigations: per-file size and type limits in rules, a UUID-shaped path requirement, and a budget alert. This is the one real abuse gap. Firebase App Check is the next step if it matters (not planned for v1).
- **The organizer can't remove files from Storage in the app.** Storage can't check the organizer list. The organizer can remove a post or cover from the app, but the file and its URL stay live until someone deletes it in the Firebase console. After moderating anything sensitive, check the Storage console.
- **Anonymous identity can be lost** (PRD RISK-002). Besides cleared site data, Safari may evict a site's local storage after a period without visits, and a private-browsing window is a fresh identity every time. For the organizer, the fix is re-running the script with the new user ID. It is worth using the same browser, outside private mode, and optionally adding the site to the phone's Home Screen.
- **The Firebase web config is public** (it ships in the JavaScript). That is normal for Firebase, but it means the rules are the only protection, so they must be tested (section 11).

## 8. Key Flows

**First visit.** The page loads, `AuthProvider` signs in anonymously, and the UI renders once auth is ready. The event page subscribes to its sections and shows "Event not found" if `details` is empty.

**Organizer bootstrap (one time).**
1. The organizer opens `/admin/`, which shows their user ID and "not an organizer".
2. The developer copies that ID into the Firebase console at `admins/<uid>` with the value `true`.
3. The organizer reloads `/admin/`, which now shows organizer controls.

**Create event (FR-001).** The form validates input. If there is a cover photo, it is processed and uploaded to `events/{id}/cover/`. A new UUID is generated with `crypto.randomUUID()`. Then one multi-path `update()` writes `events/{id}/details` and `eventIndex/{id}`. The organizer lands on the event page, which shows the share controls.

**RSVP (FR-003).** `set()` on `rsvps/{myUid}` with name, status, headcount and `updatedAt`. Changing or removing it is another `set()` or `remove()` on the same node.

**Potluck sign-up (FR-008).** `push()` a claim `{ uid, name, itemId, quantity }`. Nothing blocks a claim. The stats show the item as covered or over-covered.

**Post a photo (FR-012).** Process the image into renditions, upload both to `events/{id}/posts/{myUid}/`, then `push()` the post with the paths and URLs. If the upload fails, no post is written.

**Vote (FR-016).** `push()` a vote entry. The UI shows my vote count per option with a control to remove one.

**Delete a post.** Remove the database node first, then delete its storage files (best effort).

**Delete event (FR-004), organizer only.**
1. Confirm in a dialog.
2. Read `details.cover` and every `posts/*/photo` to collect the storage paths.
3. One atomic `update()` sets `events/{id}` and `eventIndex/{id}` to null.
4. Delete the collected storage files (best effort). Leftovers from a failure are harmless and can be cleaned in the console.

The database is deleted first so the event disappears immediately and consistently, even if file cleanup is interrupted.

## 9. Infrastructure and Deployment

### 9.1 Firebase project setup (manual, one time)
1. Create a Firebase project and upgrade to **Blaze** (see 2.2). Add a budget alert.
2. Enable **Authentication → Anonymous**.
3. Create the **Realtime Database** in `us-central1`. The location can't be changed later.
4. Create the **Cloud Storage** bucket in `us-central1`.
5. Register a web app and copy its config into `NEXT_PUBLIC_FIREBASE_*` environment variables.
6. Deploy the rules (`firebase deploy --only database,storage`).
7. Run the organizer bootstrap (section 8).

### 9.2 Build and deploy
- `next build` produces `out/`. `firebase deploy --only hosting` publishes it.
- Config in `next.config.js`: `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`.
- One production project. Local development uses the **Emulator Suite** (Auth, Database, Storage, Hosting) so no real data is touched.
- A manual deploy from the developer's machine is enough for a one-off site. CI is optional.

### 9.3 Hosting headers (`firebase.json`)
Because the event URL is the access secret, headers keep it from leaking and keep events out of search:

| Header | Value | Why |
|---|---|---|
| `Referrer-Policy` | `no-referrer` | The event URL is never sent to other sites (including Firebase Storage image requests) |
| `X-Robots-Tag` | `noindex, nofollow` | Keep event pages out of search results |
| `X-Content-Type-Options` | `nosniff` | Standard hardening |
| `X-Frame-Options` | `DENY` | No embedding |
| `Cache-Control` | `public, max-age=31536000, immutable` for `/_next/static/**`; `no-cache` for HTML | Fast repeat loads, fresh deploys |

Also: a `robots.txt` that disallows everything, and a `Content-Security-Policy` limited to the app's own origin and the Firebase endpoints (to be tuned during build, since Next's inline scripts need care in a static export).

### 9.4 Cost and operations
- Expected usage is tiny (a family event). Cost risk comes from photo storage and downloads, so cap sizes (rules and client) and keep the budget alert.
- No analytics or third-party scripts.
- No monitoring beyond the Firebase console usage pages.
- Backups: events are deleted permanently by design, so none are planned. The organizer can export the database from the console if wanted.

## 10. Non-Functional Requirement Mapping

| NFR | How it is met |
|---|---|
| NFR-001 Usability | No sign-in screen. One-tap RSVP. Mobile-first layout. Few steps per task. Verified in manual testing against the one-minute target. |
| NFR-002 Performance | Client-side resize to thumbnail and full renditions, immutable cache headers, lazy loading, CDN hosting. Verified on a throttled mobile profile against the 2-second p95 target. |
| NFR-003 Security | Anonymous auth, database-list organizer role, ownership rules, validation rules, no list access. Tested directly (section 11). |
| NFR-004 Privacy | Unguessable UUIDs, no read at `/events`, `no-referrer`, `noindex`, no analytics. |
| NFR-005 Accessibility | Accessible primitives, tokens chosen for contrast, aria-live regions, axe checks, manual screen reader pass. |
| NFR-006 Mobile-first | Designed at phone width first. Playwright runs with mobile viewports. |
| NFR-007 Brand and design | MUI theme built from `theme/tokens.ts`. A unit test checks every approved color pairing against WCAG AA. Design rules are in `DESIGN_SYSTEM.md`. |

## 11. Testing Strategy

1. **Security rules tests (highest priority).** Run against the emulator as three identities: *unauthenticated*, *attendee*, *organizer (listed in `admins`)*. At minimum:
   - Unauthenticated: every read and write fails.
   - Attendee: cannot read `/events` or `/eventIndex`. Can read `/events/{id}`. Cannot write `details`. Can write only their own RSVP, claims, posts, polls and votes. Cannot edit someone else's. Cannot create an organizer-style potluck item. Cannot write to a nonexistent event. Validation rejects oversized text and bad enums.
   - Organizer: can list `eventIndex`, create and delete events, and edit or delete any entry.
   - Storage: attendee can't write the cover or someone else's photo path. Oversized or non-image files fail. Listing fails for everyone.
2. **Unit tests (Vitest).** Stats, time conversion (including daylight saving boundaries), limits and Zod schemas, link construction.
3. **End-to-end (Playwright on emulators).** One test per user flow in section 8, run at a phone viewport. Includes the organizer bootstrap.
4. **Accessibility.** axe checks on each page in each state, plus a manual VoiceOver and keyboard pass.
5. **Manual.** Real-phone check of photo upload (including a large camera photo), QR scan between two phones, and a throttled-network run.

## 12. Suggested Build Order (seed for the task list)

Ordered so each step is testable and the risky parts (rules, auth) come first.

| Step | Scope | Requirements |
|---|---|---|
| **M0 Setup** | Next.js static export, TypeScript, MUI theme and tokens, Open Sans, lint, Firebase project, emulators, env config, base layout, style guide page, contrast test | NFR-005, 006, 007 |
| **M1 Identity and rules foundation** | `AuthProvider`, anonymous sign-in, `admins` check, `/admin/` ID panel, base database and storage rules, and the rules test harness | FR-019, 020, 021, 024 |
| **M2 Events** | Create, view, edit, delete event. `eventIndex`, organizer event list, Denver time handling, cover photo, image pipeline | FR-001, 002, 004, 022 |
| **M3 RSVP and stats** | Display name, RSVP, RSVP list, headcount stats | FR-003, 023, 005 (headcount) |
| **M4 Potluck** | Items, sign-ups, custom items, edit and remove, coverage stats | FR-007 to 010, 005 (potluck) |
| **M5 Feed** | Messages, photo posts (two renditions), newest-first feed with pagination, edit and delete | FR-011 to 014 |
| **M6 Polls** | Create, vote (unlimited), remove vote, results, manage | FR-015 to 018 |
| **M7 Share, polish, hardening** | Copy link, QR code, Web Share, hosting headers and CSP, connection banner, error states, a11y and performance pass, deploy | FR-006, NFR-001 to 006 |

Rules for each area are written and tested **in the same step** as the feature that uses them, not at the end.

## 13. Other Decisions (defaults, easy to change)

| ID | Decision | Alternative considered |
|---|---|---|
| D1 | Event ID in a query parameter on one static page | Path-based (`/e/<id>`) with hosting rewrites. More fragile with Next's router in a static export. |
| D2 | Separate `eventIndex` for the organizer's list | Reading `/events` directly. It would download every event's full data. |
| D3 | RSVP keyed by user ID | Push-ID RSVPs. They need a "one per user" check that rules do poorly. |
| D4 | Votes as individual entries | Per-option counters. They can't attribute or remove a vote per person. |
| D5 | Tokenized download URLs for images | Authenticated blob fetches. They break caching and plain `<img>` tags. |
| D6 | Two image renditions for posts | One image. It would be slow in a mobile feed (NFR-002). |
| D7 | Custom potluck items are items with `isCustom` | A separate collection. It would duplicate sign-up logic. |
| D8 | No Cloud Functions | Functions could verify event existence for uploads or clean up files, but they conflict with the no-server constraint and add cost. |
| D9 | Feed paginated by key (`limitToLast`) | Loading all posts. Fine for a few posts, wasteful for hundreds of photos. |
| D10 | Names stored as snapshots on each entry | Looking names up by user ID. It would need a profile node and more reads. |

## 14. Risks and Open Items

| Item | Notes |
|---|---|
| Storage can't see the organizer list | Decided (2.1). Files removed from the app need console cleanup. |
| Blaze billing | Needs a billing account (2.2). Budget alerts don't cap spending. |
| Orphan uploads | Storage rules can't verify an event exists (7.3). Accepted for v1, with App Check as a later option. |
| Safari storage eviction | May reset anonymous identities after inactivity (7.3). Accepted per PRD. Organizer recovery is editing `admins` by hand. |
| Rules correctness | The only real security boundary. Mitigated by the rules test suite (section 11). |
| Cloud Storage and Firebase pricing | Terms change. Re-verify at project creation. |

## 15. Next Steps

1. **Create the Firebase project** (Blaze, `us-central1`) when you're ready. The build uses the emulators until then.
2. **Generate the markdown task list** from section 12, with a checklist per step, acceptance checks taken from the PRD, and the matching rules tests.
3. **Build**, working through the task list in order.

---

## Appendix A: Environment Variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web config (public by design) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | Realtime Database URL |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | |
| `NEXT_PUBLIC_USE_EMULATORS` | `true` in local development |

The repo contains no service keys and no admin tooling. Organizer setup is a manual console edit (Appendix C).

## Appendix B: Security Rules Drafts

**These are drafts to start from. They must be finished and verified with the emulator test suite before any deploy.** Notes on reading them:
- Expressions that dereference a missing `auth` evaluate to false, so unauthenticated requests fail.
- The `.write` grant on `/events/$eventId` for admins cascades to every child. Children therefore only need to describe what **attendees** may do. `.validate` rules still apply to admin writes.
- `now` is the server time. Clients write `ServerValue.TIMESTAMP`.
- Limits come from PRD section 9.

### B.1 Realtime Database (`database.rules.json`)

```json
{
  "rules": {
    ".read": false,
    ".write": false,

    "admins": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": false
      }
    },

    "eventIndex": {
      ".read": "auth != null && root.child('admins').child(auth.uid).val() === true",
      "$eventId": {
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",
        ".validate": "newData.hasChildren(['title', 'startsAt', 'createdAt'])",
        "title":     { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 200" },
        "startsAt":  { ".validate": "newData.isNumber()" },
        "createdAt": { ".validate": "newData.isNumber()" },
        "$other":    { ".validate": false }
      }
    },

    "events": {
      "$eventId": {
        ".read": "auth != null",
        ".write": "auth != null && root.child('admins').child(auth.uid).val() === true",

        "details": {
          ".validate": "newData.hasChildren(['title', 'startsAt', 'location', 'createdAt']) && $eventId.matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)",
          "title":       { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 200" },
          "startsAt":    { ".validate": "newData.isNumber()" },
          "location":    { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 500" },
          "description": { ".validate": "newData.isString() && newData.val().length <= 5000" },
          "cover": {
            "path": { ".validate": "newData.isString() && newData.val().length <= 300" },
            "url":  { ".validate": "newData.isString() && newData.val().length <= 2000" },
            "$other": { ".validate": false }
          },
          "createdAt":   { ".validate": "newData.isNumber()" },
          "updatedAt":   { ".validate": "newData.isNumber()" },
          "$other":      { ".validate": false }
        },

        "rsvps": {
          "$uid": {
            ".write": "auth != null && auth.uid === $uid && root.child('events').child($eventId).child('details').exists()",
            ".validate": "newData.hasChildren(['name', 'status', 'updatedAt']) && (newData.child('status').val() === 'not_attending' || newData.child('headcount').exists())",
            "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
            "status":    { ".validate": "newData.val() === 'attending' || newData.val() === 'not_attending'" },
            "headcount": { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 999 && newData.val() % 1 === 0" },
            "updatedAt": { ".validate": "newData.val() === now" },
            "$other":    { ".validate": false }
          }
        },

        "potluckItems": {
          "$itemId": {
            ".write": "auth != null && root.child('events').child($eventId).child('details').exists() && ((newData.exists() && newData.child('createdBy').val() === auth.uid && newData.child('isCustom').val() === true && !newData.child('quantityNeeded').exists() && (!data.exists() || data.child('createdBy').val() === auth.uid)) || (!newData.exists() && data.child('createdBy').val() === auth.uid && data.child('isCustom').val() === true))",
            ".validate": "newData.hasChildren(['name', 'createdBy', 'isCustom', 'createdAt']) && (newData.child('isCustom').val() === true || newData.child('quantityNeeded').exists())",
            "name":           { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 100" },
            "quantityNeeded": { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 999 && newData.val() % 1 === 0" },
            "isCustom":       { ".validate": "newData.isBoolean()" },
            "createdBy":      { ".validate": "newData.isString()" },
            "createdAt":      { ".validate": "(!data.exists() && newData.val() === now) || (data.exists() && newData.val() === data.val())" },
            "$other":         { ".validate": false }
          }
        },

        "potluckClaims": {
          "$claimId": {
            ".write": "auth != null && root.child('events').child($eventId).child('details').exists() && ((newData.exists() && newData.child('uid').val() === auth.uid && (!data.exists() || data.child('uid').val() === auth.uid)) || (!newData.exists() && (data.child('uid').val() === auth.uid || root.child('events').child($eventId).child('potluckItems').child(data.child('itemId').val()).child('createdBy').val() === auth.uid)))",
            ".validate": "newData.hasChildren(['uid', 'name', 'itemId', 'quantity', 'createdAt']) && root.child('events').child($eventId).child('potluckItems').child(newData.child('itemId').val()).exists()",
            "uid":       { ".validate": "newData.isString()" },
            "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
            "itemId":    { ".validate": "newData.isString()" },
            "quantity":  { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 999 && newData.val() % 1 === 0" },
            "createdAt": { ".validate": "(!data.exists() && newData.val() === now) || (data.exists() && newData.val() === data.val())" },
            "updatedAt": { ".validate": "newData.val() === now" },
            "$other":    { ".validate": false }
          }
        },

        "posts": {
          "$postId": {
            ".write": "auth != null && root.child('events').child($eventId).child('details').exists() && ((newData.exists() && newData.child('uid').val() === auth.uid && (!data.exists() || data.child('uid').val() === auth.uid)) || (!newData.exists() && data.child('uid').val() === auth.uid))",
            ".validate": "newData.hasChildren(['uid', 'name', 'type', 'createdAt']) && (!data.exists() || newData.child('type').val() === data.child('type').val()) && ((newData.child('type').val() === 'message' && newData.child('text').exists() && !newData.child('photo').exists()) || (newData.child('type').val() === 'photo' && newData.child('photo').exists() && !newData.child('text').exists()))",
            "uid":       { ".validate": "newData.isString()" },
            "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
            "type":      { ".validate": "newData.val() === 'message' || newData.val() === 'photo'" },
            "text":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 5000" },
            "photo": {
              "thumbPath": { ".validate": "newData.isString() && newData.val().beginsWith('events/' + $eventId + '/posts/' + newData.parent().parent().child('uid').val() + '/')" },
              "fullPath":  { ".validate": "newData.isString() && newData.val().beginsWith('events/' + $eventId + '/posts/' + newData.parent().parent().child('uid').val() + '/')" },
              "thumbUrl":  { ".validate": "newData.isString() && newData.val().length <= 2000" },
              "fullUrl":   { ".validate": "newData.isString() && newData.val().length <= 2000" },
              "width":     { ".validate": "newData.isNumber()" },
              "height":    { ".validate": "newData.isNumber()" },
              "$other":    { ".validate": false }
            },
            "createdAt": { ".validate": "(!data.exists() && newData.val() === now) || (data.exists() && newData.val() === data.val())" },
            "updatedAt": { ".validate": "newData.val() === now" },
            "$other":    { ".validate": false }
          }
        },

        "polls": {
          "$pollId": {
            ".write": "auth != null && root.child('events').child($eventId).child('details').exists() && ((newData.exists() && newData.child('uid').val() === auth.uid && (!data.exists() || data.child('uid').val() === auth.uid)) || (!newData.exists() && data.child('uid').val() === auth.uid))",
            ".validate": "newData.hasChildren(['uid', 'name', 'question', 'options', 'createdAt'])",
            "uid":      { ".validate": "newData.isString()" },
            "name":     { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
            "question": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 300" },
            "options": {
              ".validate": "newData.numChildren() >= 2 && newData.numChildren() <= 20",
              "$optionId": {
                ".validate": "newData.hasChildren(['text', 'order'])",
                "text":   { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 200" },
                "order":  { ".validate": "newData.isNumber()" },
                "$other": { ".validate": false }
              }
            },
            "createdAt": { ".validate": "(!data.exists() && newData.val() === now) || (data.exists() && newData.val() === data.val())" },
            "$other":    { ".validate": false }
          }
        },

        "votes": {
          "$pollId": {
            "$voteId": {
              ".write": "auth != null && root.child('events').child($eventId).child('details').exists() && ((newData.exists() && !data.exists() && newData.child('uid').val() === auth.uid) || (!newData.exists() && (data.child('uid').val() === auth.uid || root.child('events').child($eventId).child('polls').child($pollId).child('uid').val() === auth.uid)))",
              ".validate": "newData.hasChildren(['uid', 'optionId', 'createdAt']) && root.child('events').child($eventId).child('polls').child($pollId).child('options').child(newData.child('optionId').val()).exists()",
              "uid":       { ".validate": "newData.isString()" },
              "optionId":  { ".validate": "newData.isString()" },
              "createdAt": { ".validate": "newData.val() === now" },
              "$other":    { ".validate": false }
            }
          }
        },

        "$other": { ".validate": false }
      }
    }
  }
}
```

**Points the tests must confirm:**
- Deleting an event, a poll or a custom item in one multi-path `update()` works. Rules evaluate against the state before the write, so the creator's rights over dependent votes and claims still apply.
- Rules treat the user-supplied `$uid`, `uid` and `createdBy` fields as untrusted. Each is compared with `auth.uid`.
- The poll option check in the vote rule works when options are edited after votes exist.

### B.2 Cloud Storage (`storage.rules`)

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {

    // Event cover photo. Create-only: a file is never overwritten or deleted by a client.
    // The database decides which file is the cover, and only the organizer can write that.
    match /events/{eventId}/cover/{fileName} {
      allow get: if request.auth != null;
      allow create: if request.auth != null
                    && request.resource.size < 10 * 1024 * 1024
                    && request.resource.contentType.matches('image/.*');
    }

    // Post photos: the uploader's user ID is in the path.
    match /events/{eventId}/posts/{uid}/{fileName} {
      allow get: if request.auth != null;
      allow create: if request.auth != null
                    && request.auth.uid == uid
                            && request.resource.size < 10 * 1024 * 1024
                            && request.resource.contentType.matches('image/.*');
      allow delete: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

There is deliberately **no `list` rule**, so nobody can enumerate files. The 10 MB cap applies to the stored file, after on-device compression (the 25 MB figure in the PRD is the limit on the file the user selects).

## Appendix C: Organizer Setup (manual)

There is no script. In the Firebase console, open Realtime Database and add the organizer's anonymous user ID under `admins`, with the value `true`. To remove an organizer, delete that entry. The organizer finds their ID on `/admin/`.

To restore an organizer who lost their identity (cleared site data, new device), add the new ID the same way and delete the old entry.
