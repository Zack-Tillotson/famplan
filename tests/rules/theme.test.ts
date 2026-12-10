import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { ATTENDEE, EVENT_ID, ORGANIZER, createEnv, makeOrganizer, seedEvent } from "./setup";

const detailsPath = `events/${EVENT_ID}/details`;
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createEnv();
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearDatabase();
  await makeOrganizer(env, ORGANIZER);
  await seedEvent(env);
});

describe("event theme (FR-025)", () => {
  it("organizer can set a known theme", async () => {
    await assertSucceeds(env.authenticatedContext(ORGANIZER).database().ref(`${detailsPath}/theme`).set("christmas"));
  });

  it("organizer can set every known theme, including ones with digits", async () => {
    const db = env.authenticatedContext(ORGANIZER).database();
    await assertSucceeds(db.ref(`${detailsPath}/theme`).set("july_4"));
    await assertSucceeds(db.ref(`${detailsPath}/theme`).set("birthday_girl"));
  });

  it("rejects an unknown theme", async () => {
    await assertFails(env.authenticatedContext(ORGANIZER).database().ref(`${detailsPath}/theme`).set("disco"));
  });

  it("rejects a non-string theme", async () => {
    await assertFails(env.authenticatedContext(ORGANIZER).database().ref(`${detailsPath}/theme`).set(42));
  });

  it("attendees cannot change the theme", async () => {
    await assertFails(env.authenticatedContext(ATTENDEE).database().ref(`${detailsPath}/theme`).set("halloween"));
  });
});
