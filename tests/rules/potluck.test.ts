import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { ATTENDEE, EVENT_ID, OTHER_ATTENDEE, ORGANIZER, createEnv, makeOrganizer, seedEvent } from "./setup";

const base = `events/${EVENT_ID}`;
const ITEM = "item-suggested";
const CUSTOM = "item-custom";
const serverTime = { ".sv": "timestamp" };

const suggested = { name: "Dessert", quantityNeeded: 2, isCustom: false, createdBy: ORGANIZER, createdAt: serverTime };
const custom = (uid: string) => ({ name: "Pie", isCustom: true, createdBy: uid, createdAt: serverTime });
const claim = (uid: string, itemId: string, quantity = 1) => ({ uid, name: "Sam", itemId, quantity, createdAt: serverTime });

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
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.database().ref(`${base}/potluckItems/${ITEM}`).set(suggested);
  });
});

describe("M4.8 suggested items are organizer-only", () => {
  it("attendee cannot add a suggested item", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckItems/new1`).set(suggested));
  });

  it("attendee cannot edit a suggested item", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckItems/${ITEM}/name`).set("Hacked"));
  });

  it("organizer can add and edit a suggested item", async () => {
    const db = env.authenticatedContext(ORGANIZER).database();
    await assertSucceeds(db.ref(`${base}/potluckItems/new1`).set(suggested));
    await assertSucceeds(db.ref(`${base}/potluckItems/${ITEM}/quantityNeeded`).set(3));
  });

  it("rejects a suggested quantity of 0 and 1000", async () => {
    const db = env.authenticatedContext(ORGANIZER).database();
    await assertFails(db.ref(`${base}/potluckItems/x`).set({ ...suggested, quantityNeeded: 0 }));
    await assertFails(db.ref(`${base}/potluckItems/x`).set({ ...suggested, quantityNeeded: 1000 }));
  });
});

describe("M4.8 custom items belong to their creator", () => {
  it("attendee can add their own custom item", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`${base}/potluckItems/${CUSTOM}`).set(custom(ATTENDEE)));
  });

  it("attendee cannot create a custom item in someone else's name", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckItems/${CUSTOM}`).set(custom(OTHER_ATTENDEE)));
  });

  it("a custom item cannot carry a suggested quantity", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckItems/${CUSTOM}`).set({ ...custom(ATTENDEE), quantityNeeded: 2 }));
  });

  it("only the creator can rename their custom item", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/potluckItems/${CUSTOM}`).set(custom(ATTENDEE));
    });
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/potluckItems/${CUSTOM}/name`).set("Apple pie"));
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/potluckItems/${CUSTOM}/name`).set("Mine now"));
  });
});

describe("M4.8 sign-ups", () => {
  it("attendee signs up for an item in their own name, any quantity", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref(`${base}/potluckClaims/c1`).set(claim(ATTENDEE, ITEM, 5)));
  });

  it("several people can sign up for the same item", async () => {
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/potluckClaims/c1`).set(claim(ATTENDEE, ITEM)));
    await assertSucceeds(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/potluckClaims/c2`).set(claim(OTHER_ATTENDEE, ITEM)));
  });

  it("cannot sign up in someone else's name", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckClaims/c1`).set(claim(OTHER_ATTENDEE, ITEM)));
  });

  it("cannot sign up for an item that doesn't exist", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckClaims/c1`).set(claim(ATTENDEE, "missing")));
  });

  it("rejects quantity 0, 1000 and decimals", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    const ref = db.ref(`${base}/potluckClaims/c1`);
    await assertFails(ref.set(claim(ATTENDEE, ITEM, 0)));
    await assertFails(ref.set(claim(ATTENDEE, ITEM, 1000)));
    await assertFails(ref.set(claim(ATTENDEE, ITEM, 1.5)));
  });

  it("can change their own quantity but not someone else's", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/potluckClaims/c1`).set(claim(ATTENDEE, ITEM, 1));
    });
    const mine = env.authenticatedContext(ATTENDEE).database().ref(`${base}/potluckClaims/c1/quantity`);
    await assertSucceeds(mine.set(2));
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/potluckClaims/c1/quantity`).set(9));
  });

  it("removes their own sign-up; the item creator can also remove it", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/potluckItems/${CUSTOM}`).set(custom(ATTENDEE));
      await ctx.database().ref(`${base}/potluckClaims/c1`).set(claim(OTHER_ATTENDEE, CUSTOM));
    });
    // Item creator removes someone else's claim on their custom item.
    await assertSucceeds(env.authenticatedContext(ATTENDEE).database().ref(`${base}/potluckClaims/c1`).remove());
  });

  it("a bystander cannot remove someone else's sign-up", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/potluckClaims/c1`).set(claim(ATTENDEE, ITEM));
    });
    await assertFails(env.authenticatedContext(OTHER_ATTENDEE).database().ref(`${base}/potluckClaims/c1`).remove());
  });
});

describe("M4.8 removing an item removes its sign-ups together", () => {
  it("the creator of a custom item can remove it and its claims in one update", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.database().ref(`${base}/potluckItems/${CUSTOM}`).set(custom(ATTENDEE));
      await ctx.database().ref(`${base}/potluckClaims/c1`).set(claim(OTHER_ATTENDEE, CUSTOM));
    });
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertSucceeds(db.ref().update({
      [`${base}/potluckItems/${CUSTOM}`]: null,
      [`${base}/potluckClaims/c1`]: null,
    }));
  });

  it("an attendee cannot remove a suggested item", async () => {
    const db = env.authenticatedContext(ATTENDEE).database();
    await assertFails(db.ref(`${base}/potluckItems/${ITEM}`).remove());
  });
});
