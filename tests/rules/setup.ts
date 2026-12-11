import { readFileSync } from "node:fs";
import path from "node:path";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";

export const PROJECT_ID = "famplan-2026";
export const ORGANIZER = "org-uid";
export const ATTENDEE = "alice-uid";
export const OTHER_ATTENDEE = "bob-uid";
/** What a Google sign-in looks like in the ID token. Organizers use this. */
export const GOOGLE_TOKEN = {
  firebase: { sign_in_provider: "google.com" as const },
  email: "organizer@example.com",
  email_verified: true,
};

/** A signed-in Google account. Pass an ID that is on the admins list to act as the organizer. */
export function googleContext(env: RulesTestEnvironment, uid: string) {
  return env.authenticatedContext(uid, GOOGLE_TOKEN);
}

/** The organizer: a verified Google account whose ID is on the admins list. */
export function organizerContext(env: RulesTestEnvironment) {
  return googleContext(env, ORGANIZER);
}

export const EVENT_ID = "3f1c0a52-8d4b-4c1e-9a7b-2e6f0d9c1a11";

const root = path.resolve(import.meta.dirname, "../..");

/** Loads the real rules files, so tests exercise exactly what gets deployed. */
export async function createEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    database: {
      host: "127.0.0.1",
      port: 9500,
      rules: readFileSync(path.join(root, "firebase/database.rules.json"), "utf8"),
    },
    storage: {
      host: "127.0.0.1",
      port: 9600,
      rules: readFileSync(path.join(root, "firebase/storage.rules"), "utf8"),
    },
  });
}

/** Writes the organizer list entry, as the developer does in the console. */
export async function makeOrganizer(env: RulesTestEnvironment, uid: string) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.database().ref(`admins/${uid}`).set(true);
  });
}

/** Seeds an event's details so child writes have a parent to attach to. */
export async function seedEvent(env: RulesTestEnvironment, eventId = EVENT_ID) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.database().ref(`events/${eventId}/details`).set({
      title: "Thanksgiving",
      startsAt: 1_700_000_000_000,
      location: "123 Main St",
      createdAt: 1,
      updatedAt: 1,
    });
    await ctx.database().ref(`eventIndex/${eventId}`).set({
      title: "Thanksgiving",
      startsAt: 1_700_000_000_000,
      createdAt: 1,
    });
  });
}
