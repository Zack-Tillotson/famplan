# Family Event Planner

A static Next.js app on Firebase (anonymous auth, Realtime Database, Cloud Storage).
Start with `PRD.md`, then `ARCHITECTURE.md` and `DESIGN_SYSTEM.md`. Work is tracked in `TASKS.md`.

## Run locally (emulators, no real project needed)

```bash
npm install
cp .env.example .env.local        # then set NEXT_PUBLIC_USE_EMULATORS=true (already the default there)
npm run emulators                 # Auth, Database and Storage on the ports in firebase.json
npm run dev                       # http://localhost:3000
```

Emulator ports are 9900 (auth), 9500 (database), 9600 (storage). Change them in `firebase.json` and `lib/firebase/client.ts` together.

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Unit tests: contrast of approved colors, limits, admin check |
| `npm run test:rules` | Security rules against the emulators (needs a JDK 11+ and the emulators started by `firebase emulators:exec`) |
| `npm run test:e2e` | Playwright end-to-end (added in a later milestone) |
| `npm run build` | Static export to `out/` |

## Organizer setup (manual, one time)

The organizer's anonymous user ID is added by hand, as described in `ARCHITECTURE.md` Appendix C:
open `/admin/` in the organizer's browser to see the ID, then add `admins/<uid>: true` in the Firebase console (Realtime Database).

## Production

Do not set `NEXT_PUBLIC_USE_EMULATORS` for production builds. Set the real `NEXT_PUBLIC_FIREBASE_*` values from the `famplan-2026` project. Deploy with `firebase deploy --only database,storage,hosting` after the Blaze billing and budget alert are in place (`TASKS.md` M7.12).
