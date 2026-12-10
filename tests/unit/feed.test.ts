import { describe, expect, it } from "vitest";
import { newestFirst, oldestKey } from "@/lib/feed";
import type { Post } from "@/lib/types";

const post = (text: string): Post => ({ uid: "u", name: "n", type: "message", text, createdAt: 1 });

describe("feed ordering (M5.3)", () => {
  it("returns posts newest first by key", () => {
    const sorted = newestFirst({ "-Na": post("first"), "-Nc": post("third"), "-Nb": post("second") });
    expect(sorted.map(([, p]) => p.text)).toEqual(["third", "second", "first"]);
  });

  it("handles no posts", () => {
    expect(newestFirst(null)).toEqual([]);
  });

  it("finds the oldest loaded key", () => {
    expect(oldestKey(["-Nc", "-Na", "-Nb"])).toBe("-Na");
    expect(oldestKey([])).toBeNull();
  });
});
