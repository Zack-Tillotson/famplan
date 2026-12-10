import { describe, expect, it } from "vitest";
import { buildOptions, myVoteIds, pollResults, removedOptionIds, validatePollDraft, voteIdsForOptions } from "@/lib/polls";
import { limits } from "@/lib/limits";
import type { PollVote } from "@/lib/types";

const opts = { o0: { text: "Pizza", order: 0 }, o1: { text: "Tacos", order: 1 }, o2: { text: "Soup", order: 2 } };
const vote = (uid: string, optionId: string): PollVote => ({ uid, optionId, createdAt: 1 });

describe("pollResults (M6.4)", () => {
  it("counts votes, shares and the leader", () => {
    const r = pollResults(opts, { a: vote("u1", "o0"), b: vote("u2", "o0"), c: vote("u3", "o1") });
    expect(r.total).toBe(3);
    expect(r.options.map((o) => [o.id, o.count, o.percent, o.leading])).toEqual([
      ["o0", 2, 67, true],
      ["o1", 1, 33, false],
      ["o2", 0, 0, false],
    ]);
  });

  it("lets one person vote more than once", () => {
    const r = pollResults(opts, { a: vote("u1", "o0"), b: vote("u1", "o0"), c: vote("u1", "o1") });
    expect(r.options.find((o) => o.id === "o0")?.count).toBe(2);
    expect(r.total).toBe(3);
  });

  it("marks every tied leader, and none before any vote", () => {
    const tie = pollResults(opts, { a: vote("u1", "o0"), b: vote("u2", "o1") });
    expect(tie.options.filter((o) => o.leading).map((o) => o.id)).toEqual(["o0", "o1"]);
    expect(pollResults(opts, null).options.some((o) => o.leading)).toBe(false);
    expect(pollResults(opts, null).total).toBe(0);
  });

  it("ignores votes for options that were removed", () => {
    const r = pollResults(opts, { a: vote("u1", "gone"), b: vote("u2", "o2") });
    expect(r.total).toBe(1);
  });

  it("returns options in display order", () => {
    const r = pollResults({ o1: { text: "B", order: 1 }, o0: { text: "A", order: 0 } }, null);
    expect(r.options.map((o) => o.text)).toEqual(["A", "B"]);
  });
});

describe("myVoteIds", () => {
  it("returns only my votes for that option, newest first", () => {
    const votes = { a: vote("me", "o0"), b: vote("other", "o0"), c: vote("me", "o0"), d: vote("me", "o1") };
    expect(myVoteIds("me", "o0", votes)).toEqual(["c", "a"]);
    expect(myVoteIds("me", "o2", votes)).toEqual([]);
  });
});

describe("buildOptions", () => {
  it("assigns IDs and order for a new poll", () => {
    expect(buildOptions([{ text: "A" }, { text: "B" }])).toEqual({
      o0: { text: "A", order: 0 },
      o1: { text: "B", order: 1 },
    });
  });

  it("keeps each row's own ID and gives new rows an unused one", () => {
    const out = buildOptions([{ id: "o0", text: "A" }, { id: "o1", text: "B" }, { text: "C" }]);
    expect(out).toEqual({
      o0: { text: "A", order: 0 },
      o1: { text: "B", order: 1 },
      o2: { text: "C", order: 2 },
    });
  });

  it("keeps votes with the right option when an earlier option is removed", () => {
    // Options were o0 A, o1 B, o2 C. The user removes A, so B and C keep their IDs.
    const out = buildOptions([{ id: "o1", text: "B" }, { id: "o2", text: "C" }]);
    expect(out).toEqual({ o1: { text: "B", order: 0 }, o2: { text: "C", order: 1 } });
  });

  it("may reuse a removed option's ID for a new option, because its votes are deleted", () => {
    const out = buildOptions([{ id: "o0", text: "A" }, { text: "New" }]);
    expect(out.o1).toEqual({ text: "New", order: 1 });
  });
});

describe("removing options", () => {
  const existing = { o0: { text: "A", order: 0 }, o1: { text: "B", order: 1 }, o2: { text: "C", order: 2 } };

  it("finds the options that were removed", () => {
    expect(removedOptionIds(existing, [{ id: "o0", text: "A" }, { text: "New" }])).toEqual(["o1", "o2"]);
    expect(removedOptionIds(existing, [{ id: "o0", text: "A" }, { id: "o1", text: "B" }, { id: "o2", text: "C" }])).toEqual([]);
  });

  it("finds the votes to delete for removed options", () => {
    const votes = { a: vote("u1", "o0"), b: vote("u2", "o1"), c: vote("u3", "o2"), d: vote("u4", "o1") };
    expect(voteIdsForOptions(["o1", "o2"], votes).sort()).toEqual(["b", "c", "d"]);
    expect(voteIdsForOptions([], votes)).toEqual([]);
  });
});

describe("validatePollDraft (M6.1)", () => {
  it("accepts a question with two or more options and drops blanks", () => {
    expect(validatePollDraft(" What's for dessert? ", ["Pie", "", "Cake"])).toEqual({
      ok: true,
      question: "What's for dessert?",
      options: ["Pie", "Cake"],
    });
  });

  it("rejects too few, too many, and too long", () => {
    expect(validatePollDraft("Q", ["Only one", " "]).ok).toBe(false);
    expect(validatePollDraft("", ["A", "B"]).ok).toBe(false);
    expect(validatePollDraft("Q", Array.from({ length: limits.pollOptionsMax + 1 }, (_, i) => `o${i}`)).ok).toBe(false);
    expect(validatePollDraft("Q", Array.from({ length: limits.pollOptionsMax }, (_, i) => `o${i}`)).ok).toBe(true);
    expect(validatePollDraft("x".repeat(limits.pollQuestionMax + 1), ["A", "B"]).ok).toBe(false);
    expect(validatePollDraft("Q", ["A", "x".repeat(limits.pollOptionMax + 1)]).ok).toBe(false);
  });
});
