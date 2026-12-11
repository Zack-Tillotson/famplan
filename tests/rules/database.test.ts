import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import {
  ATTENDEE,
  EVENT_ID,
  OTHER_ATTENDEE,
  ORGANIZER,
  createEnv,
  makeOrganizer,
  seedEvent, organizerContext, googleContext } from "./setup";

const validDetails = {
  title: "Thanksgiving",
  startsAt: 1_700_000_000_000,
  location: "123 Main St",
  createdAt: 1,
  updatedAt: 1,
};

const validRsvp = {
  name: "Alice",
  status: "attending",
  headcount: 2,
  updatedAt: { ".sv": "timestamp" },
};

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

describe("M1.8 unauthenticated: everything denied", () => {
  it("cannot read an event", async () => {
    const db = env.unauthenticatedContext().database();
    await assertFails(db.ref(`events/${EVENT_ID}/details`).get());
  });

  it("cannot read the event index", async () => {
    const db = env.unauthenticatedContext().database();
    await assertFails(db.ref("eventIndex").get());
  });

  it("cannot read the organizer list", async () => {
    const db = env.unauthenticatedContext().database();
    await assertFails(db.ref(`admins/${ORGANIZER}`).get());
  });

  it("cannot write an RSVP", async () => {
    const db = env.unauthenticatedContext().database();
    await assertFails(db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set(validRsvp));
  });

  it("cannot read the root", async () => {
    const db = env.unauthenticatedContext().database();
    await assertFails(db.ref("/").get());
  });
});

describe("M1.9 enumeration and organizer list", () => {
  it("attendee cannot list /events", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref("events").get());
  });

  it("attendee cannot list /eventIndex", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref("eventIndex").get());
  });

  it("attendee cannot read the root", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref("/").get());
  });

  it("attendee can read a known event by its UUID", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`events/${EVENT_ID}/details`).get());
  });

  it("attendee can read their own admins entry", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`admins/${ATTENDEE}`).get());
  });

  it("attendee cannot read the organizer's admins entry", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`admins/${ORGANIZER}`).get());
  });

  it("attendee cannot add themselves to admins", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`admins/${ATTENDEE}`).set(true));
  });

  it("organizer cannot write admins either (only the console can)", async () => {
    const db = organizerContext(env).database();
    await assertFails(db.ref(`admins/${ATTENDEE}`).set(true));
  });
});

describe("organizer must be a verified Google account on the list", () => {
  const anon = () => env.authenticatedContext(ORGANIZER).database();

  it("an anonymous user whose ID is on the list is NOT an organizer", async () => {
    // Same ID as the listed organizer, but signed in anonymously (the old way).
    await assertFails(anon().ref("eventIndex").get());
    await assertFails(anon().ref(`events/${EVENT_ID}/details/title`).set("Hacked"));
    await assertFails(anon().ref(`events/${EVENT_ID}`).remove());
  });

  it("a Google account that is not on the list is NOT an organizer", async () => {
    const db = googleContext(env, "stranger-uid").database();
    await assertFails(db.ref("eventIndex").get());
    await assertFails(db.ref(`events/${EVENT_ID}/details/title`).set("Hacked"));
  });

  it("a listed Google account with an unverified email is NOT an organizer", async () => {
    const db = env
      .authenticatedContext(ORGANIZER, { firebase: { sign_in_provider: "google.com" }, email_verified: false })
      .database();
    await assertFails(db.ref("eventIndex").get());
  });

  it("a listed, verified Google account is the organizer", async () => {
    const db = googleContext(env, ORGANIZER).database();
    await assertSucceeds(db.ref("eventIndex").get());
  });
});

describe("M1.10 organizer", () => {
  it("can read the event index", async () => {
    const db = organizerContext(env).database();
    await assertSucceeds(db.ref("eventIndex").get());
  });

  it("can read their own admins entry as true", async () => {
    const db = organizerContext(env).database();
    const snap = await db.ref(`admins/${ORGANIZER}`).get();
    if (snap.val() !== true) throw new Error("organizer entry should read as true");
  });

  it("can create a new event and index entry in one update", async () => {
    const db = organizerContext(env).database();
    const id = "11111111-2222-4333-8444-555555555555";
    await assertSucceeds(
      db.ref().update({
        [`events/${id}/details`]: validDetails,
        [`eventIndex/${id}`]: { title: "Thanksgiving", startsAt: 1, createdAt: 1 },
      }),
    );
  });

  it("can change or remove an attendee's RSVP", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set(validRsvp);
    });
    const db = organizerContext(env).database();
    await assertSucceeds(db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}/headcount`).set(4));
    await assertSucceeds(db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).remove());
  });

  it("is still bound by validation rules", async () => {
    const db = organizerContext(env).database();
    await assertFails(
      db.ref(`eventIndex/${EVENT_ID}/title`).set("x".repeat(201)),
    );
  });
});

describe("events are only writable by the organizer", () => {
  it("attendee cannot change event details", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`events/${EVENT_ID}/details/title`).set("Hacked"));
  });

  it("attendee cannot create an event", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(
      db.ref("events/99999999-9999-4999-8999-999999999999/details").set(validDetails),
    );
  });

  it("attendee cannot delete an event", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`events/${EVENT_ID}`).remove());
  });

  it("attendee cannot write the event index", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`eventIndex/${EVENT_ID}`).remove());
  });

  it("rejects a details node whose key is not a UUID", async () => {
    const db = organizerContext(env).database();
    await assertFails(db.ref("events/not-a-uuid/details").set(validDetails));
  });
});

describe("M3.6 RSVPs (owner-only, validated)", () => {
  it("attendee writes their own RSVP", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set(validRsvp));
  });

  it("attendee cannot write someone else's RSVP", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`events/${EVENT_ID}/rsvps/${OTHER_ATTENDEE}`).set(validRsvp));
  });

  it("rejects headcount 0, 1000 and decimals", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    const ref = db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`);
    await assertFails(ref.set({ ...validRsvp, headcount: 0 }));
    await assertFails(ref.set({ ...validRsvp, headcount: 1000 }));
    await assertFails(ref.set({ ...validRsvp, headcount: 2.5 }));
  });

  it("'attending' needs a headcount", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(
      db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set({
        name: "Alice",
        status: "attending",
        updatedAt: { ".sv": "timestamp" },
      }),
    );
  });

  it("'maybe' is not a valid status (PRD v0.3)", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(
      db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set({
        name: "Alice",
        status: "maybe",
        headcount: 1,
        updatedAt: { ".sv": "timestamp" },
      }),
    );
  });

  it("cannot RSVP to an event that does not exist", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(
      db.ref(`events/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/rsvps/${ATTENDEE}`).set(validRsvp),
    );
  });

  it("a name longer than 60 characters is rejected", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(
      db.ref(`events/${EVENT_ID}/rsvps/${ATTENDEE}`).set({
        ...validRsvp,
        name: "x".repeat(61),
      }),
    );
  });
});
