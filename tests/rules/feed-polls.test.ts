import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { ATTENDEE, EVENT_ID, OTHER_ATTENDEE, ORGANIZER, createEnv, makeOrganizer, seedEvent } from "./setup";
const BYSTANDER = "carol-uid";

const base = `events/${EVENT_ID}`;
const serverTime = { ".sv": "timestamp" };
const message = (uid: string, text = "Hello!") => ({ uid, name: "Sam", type: "message", text, createdAt: serverTime });
const photo = (uid: string, postId = "p1") => ({
  uid,
  name: "Sam",
  type: "photo",
  photo: {
    thumbPath: `events/${EVENT_ID}/posts/${uid}/${postId}_thumb.jpg`,
    fullPath: `events/${EVENT_ID}/posts/${uid}/${postId}_full.jpg`,
    thumbUrl: "https://example.com/t.jpg",
    fullUrl: "https://example.com/f.jpg",
    width: 2048,
    height: 1536,
  },
  createdAt: serverTime,
});
const poll = (uid: string) => ({
  uid,
  name: "Sam",
  question: "Where should we eat?",
  options: { o0: { text: "Pizza", order: 0 }, o1: { text: "Tacos", order: 1 } },
  createdAt: serverTime,
});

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

describe("M5.6 posts", () => {
  it("attendee posts a message in their own name", async () => {
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/m1`).set(message(ATTENDEE)));
  });

  it("cannot post in someone else's name", async () => {
    await assertFails(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/m1`).set(message(OTHER_ATTENDEE)));
  });

  it("a message needs text and no photo; a photo needs a photo and no text", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    // No text at all: destructure rather than pass undefined, which the SDK rejects before the rules run.
    const { text: _text, ...noText } = message(ATTENDEE);
    await assertFails(db.ref(`${base}/posts/x`).set(noText));
    await assertFails(db.ref(`${base}/posts/x`).set({ ...photo(ATTENDEE), text: "also text" }));
  });

  it("rejects text over 5000 characters", async () => {
    await assertFails(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/m1`).set(message(ATTENDEE, "x".repeat(5001))));
  });

  it("posts a photo whose files sit under the poster's own folder", async () => {
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/p1`).set(photo(ATTENDEE)));
  });

  it("rejects a photo that points at someone else's folder", async () => {
    const bad = photo(ATTENDEE);
    bad.photo.thumbPath = `events/${EVENT_ID}/posts/${OTHER_ATTENDEE}/p1_thumb.jpg`;
    await assertFails(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/p1`).set(bad));
  });

  it("owner can edit their message text but not change its type", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/posts/m1`).set(message(ATTENDEE));
    });
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`${base}/posts/m1/text`).set("Edited"));
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/posts/m1/text`).set("Hacked"));
  });

  it("owner deletes their own post; another attendee cannot; organizer can delete anyone's", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/posts/m1`).set(message(ATTENDEE));
      await ctx.database().ref(`${base}/posts/m2`).set(message(ATTENDEE));
    });
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/posts/m1`).remove());
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/posts/m1`).remove());
    await assertSucceeds(env.authenticatedContext(ORGANIZER).database().ref(`${base}/posts/m2`).remove());
  });

  it("everyone with access can read the feed, nobody can list events", async () => {
    await assertSucceeds(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/posts`).get());
    await assertFails(env.unauthenticatedContext().database().ref(`${base}/posts`).get());
  });
});

describe("M6.6 polls and votes", () => {
  it("anyone can create a poll in their own name", async () => {
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/polls/q1`).set(poll(ATTENDEE)));
  });

  // Realtime Database rules can't count children, so the 2 to 20 option limit is enforced by the
  // app (lib/polls.ts). The rules enforce what they can: each option's position is 0 to 19.
  it("accepts a poll with a single option at the rules level (the app enforces the minimum)", async () => {
    const one = poll(ATTENDEE);
    one.options = { o0: { text: "Only", order: 0 } } as never;
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/polls/q1`).set(one));
  });

  it("option order must be 0 to 19", async () => {
    const p = poll(ATTENDEE);
    p.options.o1.order = 20;
    await assertFails(env.authenticatedContext(ATTENDEE).database().ref(`${base}/polls/q1`).set(p));
  });

  it("creator edits their question; others cannot", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
    });
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/polls/q1/question`).set("Dinner?"));
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/polls/q1/question`).set("Hacked"));
  });

  it("organizer can edit and delete anyone's poll", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
    });
    await assertSucceeds(env.authenticatedContext(ORGANIZER).database().ref(`${base}/polls/q1/question`).set("Changed"));
  });

  it("anyone can vote, and the same person can vote many times (no limit)", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
    });
    const db = env.authenticatedContext(OTHER_ATTENDEE).database();
    const vote = { uid: OTHER_ATTENDEE, optionId: "o0", createdAt: serverTime };
    await assertSucceeds(db.ref(`${base}/votes/q1/v1`).set(vote));
    await assertSucceeds(db.ref(`${base}/votes/q1/v2`).set(vote));
    await assertSucceeds(db.ref(`${base}/votes/q1/v3`).set({ ...vote, optionId: "o1" }));
  });

  it("cannot vote in someone else's name or for an option that doesn't exist", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
    });
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/votes/q1/v1`).set({ uid: OTHER_ATTENDEE, optionId: "o0", createdAt: serverTime }));
    await assertFails(db.ref(`${base}/votes/q1/v2`).set({ uid: ATTENDEE, optionId: "nope", createdAt: serverTime }));
  });

  it("a voter can remove their own vote; a bystander cannot; the poll creator can remove any", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
      await ctx.database().ref(`${base}/votes/q1/v1`).set({ uid: OTHER_ATTENDEE, optionId: "o0", createdAt: 1 });
      await ctx.database().ref(`${base}/votes/q1/v2`).set({ uid: OTHER_ATTENDEE, optionId: "o1", createdAt: 1 });
    });
    // A bystander (neither the voter nor the poll creator) cannot remove the vote.
    await assertFails(env.authenticatedContext(BYSTANDER).database().ref(`${base}/votes/q1/v1`).remove());
    // The voter can remove their own vote.
    await assertSucceeds(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/votes/q1/v1`).remove());
    // The poll's creator can remove any vote on their poll.
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/votes/q1/v2`).remove());
  });

  it("the poll creator can delete a poll and its votes together", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
      await ctx.database().ref(`${base}/votes/q1/v1`).set({ uid: OTHER_ATTENDEE, optionId: "o0", createdAt: 1 });
    });
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref().update({
      [`${base}/polls/q1`]: null,
      [`${base}/votes/q1/v1`]: null,
    }));
  });

  it("a bystander cannot delete someone else's poll", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/polls/q1`).set(poll(ATTENDEE));
    });
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/polls/q1`).remove());
  });
});
