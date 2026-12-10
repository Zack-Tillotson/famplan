import { describe, expect, it } from "vitest";
import { headcountStats, itemCoverage, potluckSummary } from "@/lib/stats";
import type { PotluckClaim, PotluckItem, Rsvp } from "@/lib/types";

const rsvp = (status: Rsvp["status"], headcount?: number): Rsvp => ({ name: "n", status, headcount, updatedAt: 1 });
const item = (name: string, quantityNeeded?: number, isCustom = false): PotluckItem => ({
  name,
  quantityNeeded,
  isCustom,
  createdBy: "org",
  createdAt: 1,
});
const claim = (itemId: string, quantity: number): PotluckClaim => ({ uid: "u", name: "n", itemId, quantity, createdAt: 1 });

describe("headcountStats (M3.4)", () => {
  it("sums attending headcounts and counts replies", () => {
    const stats = headcountStats({
      a: rsvp("attending", 3),
      b: rsvp("attending", 1),
      c: rsvp("not_attending"),
      d: rsvp("not_attending"),
    });
    expect(stats).toEqual({ attendingPeople: 4, attendingResponses: 2, notAttendingResponses: 2 });
  });

  it("is all zeros with no replies", () => {
    expect(headcountStats(null)).toEqual({ attendingPeople: 0, attendingResponses: 0, notAttendingResponses: 0 });
    expect(headcountStats({})).toEqual({ attendingPeople: 0, attendingResponses: 0, notAttendingResponses: 0 });
  });

  it("counts an attending reply without a headcount as one person", () => {
    expect(headcountStats({ a: rsvp("attending") }).attendingPeople).toBe(1);
  });
});

describe("itemCoverage (M4.5)", () => {
  const dessert = item("Dessert", 2);

  it("reports each status", () => {
    expect(itemCoverage(dessert, []).status).toBe("unclaimed");
    expect(itemCoverage(dessert, [claim("d", 1)]).status).toBe("partial");
    expect(itemCoverage(dessert, [claim("d", 1), claim("d", 1)]).status).toBe("covered");
    expect(itemCoverage(dessert, [claim("d", 5)]).status).toBe("over");
  });

  it("sums quantities from several people", () => {
    expect(itemCoverage(dessert, [claim("d", 1), claim("d", 3)])).toEqual({ claimed: 4, needed: 2, status: "over" });
  });

  it("treats custom items as open, with no needed quantity", () => {
    expect(itemCoverage(item("Pie", undefined, true), [claim("p", 2)])).toEqual({ claimed: 2, needed: null, status: "open" });
  });
});

describe("potluckSummary", () => {
  it("counts only suggested items and lists what's still needed", () => {
    const items = {
      main: item("Main dish", 1),
      dessert: item("Dessert", 2),
      drinks: item("Drinks", 3),
      pie: item("Grandma's pie", undefined, true),
    };
    const claims = {
      c1: claim("main", 1),
      c2: claim("dessert", 1),
      c3: claim("pie", 1),
    };
    expect(potluckSummary(items, claims)).toEqual({
      suggestedTotal: 3,
      suggestedCovered: 1,
      stillNeeded: ["Dessert", "Drinks"],
    });
  });

  it("handles an empty potluck", () => {
    expect(potluckSummary(null, null)).toEqual({ suggestedTotal: 0, suggestedCovered: 0, stillNeeded: [] });
  });
});
