import { describe, expect, it } from "vitest";
import { hasGoogleProvider, isOrganizer } from "@/lib/auth/roles";

describe("organizer role (Google sign-in)", () => {
  it("detects a Google account among a user's providers", () => {
    expect(hasGoogleProvider([{ providerId: "google.com" }])).toBe(true);
    expect(hasGoogleProvider([{ providerId: "password" }, { providerId: "google.com" }])).toBe(true);
  });

  it("anonymous users have no providers", () => {
    expect(hasGoogleProvider([])).toBe(false);
    expect(hasGoogleProvider([{ providerId: "firebase" }])).toBe(false);
  });

  it("an organizer needs both a Google sign-in and a place on the list", () => {
    expect(isOrganizer(true, true)).toBe(true);
    expect(isOrganizer(true, false)).toBe(false); // Google account that isn't listed
    expect(isOrganizer(false, true)).toBe(false); // listed ID, but signed in anonymously
    expect(isOrganizer(false, false)).toBe(false);
  });
});
