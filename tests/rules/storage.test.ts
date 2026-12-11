import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { ATTENDEE, EVENT_ID, OTHER_ATTENDEE, ORGANIZER, createEnv, googleContext } from "./setup";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const IMAGE = { contentType: "image/jpeg" };

// Compat upload tasks are thenable but not typed as Promises; wrap them so assertions accept them.
type Storage = ReturnType<RulesTestEnvironment["unauthenticatedContext"]>["storage"] extends () => infer S
  ? S
  : never;
type Bytes = Uint8Array;
type Meta = { contentType: string };
const put = (storage: Storage, path: string, bytes: Bytes, meta: Meta) =>
  Promise.resolve(storage.ref(path).put(bytes, meta));

// Each test gets its own cover file, so no test depends on state left by another.
let uniq = 0;
const newCoverPath = () => `events/${EVENT_ID}/cover/cover-${++uniq}.jpg`;
const postPath = (uid: string, name = "p1_thumb.jpg") =>
  `events/${EVENT_ID}/posts/${uid}/${name}`;

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createEnv();
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearStorage();
});

async function seed(path: string) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.storage().ref(path).put(JPEG, IMAGE);
  });
}

describe("M1.11 storage: unauthenticated", () => {
  it("cannot read a cover", async () => {
    const path = newCoverPath();
    await seed(path);
    const storage = env.unauthenticatedContext().storage();
    await assertFails(storage.ref(path).getDownloadURL());
  });

  it("cannot upload a post photo", async () => {
    const storage = env.unauthenticatedContext().storage();
    await assertFails(put(storage, postPath(ATTENDEE), JPEG, IMAGE));
  });
});

describe("M1.11 storage: covers are create-only and need a Google sign-in", () => {
  it("a Google-signed-in organizer account can create a cover file", async () => {
    const storage = googleContext(env, ORGANIZER).storage();
    await assertSucceeds(put(storage, newCoverPath(), JPEG, IMAGE));
  });

  it("an anonymous visitor cannot create a cover file", async () => {
    const storage = env.authenticatedContext(ATTENDEE).storage();
    await assertFails(put(storage, newCoverPath(), JPEG, IMAGE));
  });

  it("a Google account with an unverified email cannot create a cover file", async () => {
    const storage = env
      .authenticatedContext(ORGANIZER, { firebase: { sign_in_provider: "google.com" }, email_verified: false })
      .storage();
    await assertFails(put(storage, newCoverPath(), JPEG, IMAGE));
  });

  it("a cover file cannot be overwritten, even by a Google account", async () => {
    const path = newCoverPath();
    await seed(path);
    const storage = googleContext(env, ORGANIZER).storage();
    await assertFails(put(storage, path, JPEG, IMAGE));
  });

  it("a cover file cannot be deleted by a client", async () => {
    const path = newCoverPath();
    await seed(path);
    const storage = googleContext(env, ORGANIZER).storage();
    await assertFails(storage.ref(path).delete());
  });

  it("rejects a non-image cover", async () => {
    const storage = googleContext(env, ORGANIZER).storage();
    await assertFails(
      put(storage, newCoverPath(), new Uint8Array([1, 2, 3]), { contentType: "text/html" }),
    );
  });

  it("rejects a cover over 10 MB after compression", async () => {
    const storage = googleContext(env, ORGANIZER).storage();
    const big = new Uint8Array(10 * 1024 * 1024 + 1);
    await assertFails(put(storage, newCoverPath(), big, IMAGE));
  });
});

describe("M1.11 storage: post photos are owned by the uploader", () => {
  it("owner creates their own post photo", async () => {
    const storage = env.authenticatedContext(ATTENDEE).storage();
    await assertSucceeds(put(storage, postPath(ATTENDEE), JPEG, IMAGE));
  });

  it("cannot upload under another user's uid", async () => {
    const storage = env.authenticatedContext(OTHER_ATTENDEE).storage();
    await assertFails(put(storage, postPath(ATTENDEE), JPEG, IMAGE));
  });

  it("owner can delete their own post photo", async () => {
    await seed(postPath(ATTENDEE));
    const storage = env.authenticatedContext(ATTENDEE).storage();
    await assertSucceeds(storage.ref(postPath(ATTENDEE)).delete());
  });

  it("another user cannot delete it", async () => {
    await seed(postPath(ATTENDEE));
    const storage = env.authenticatedContext(OTHER_ATTENDEE).storage();
    await assertFails(storage.ref(postPath(ATTENDEE)).delete());
  });

  it("a signed-in user can read a post photo", async () => {
    await seed(postPath(ATTENDEE));
    const storage = env.authenticatedContext(OTHER_ATTENDEE).storage();
    await assertSucceeds(storage.ref(postPath(ATTENDEE)).getDownloadURL());
  });

  it("rejects an oversized post photo", async () => {
    const storage = env.authenticatedContext(ATTENDEE).storage();
    await assertFails(
      put(storage, postPath(ATTENDEE), new Uint8Array(10 * 1024 * 1024 + 1), IMAGE),
    );
  });
});

describe("M1.11 storage: nobody can list", () => {
  it("attendee cannot list an event's files", async () => {
    await seed(postPath(ATTENDEE));
    const storage = env.authenticatedContext(ATTENDEE).storage();
    await assertFails(storage.ref(`events/${EVENT_ID}/posts/${ATTENDEE}`).listAll());
  });
});
