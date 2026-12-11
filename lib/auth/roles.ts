/** True when a signed-in user has a Google account linked (organizers sign in this way). */
export function hasGoogleProvider(providerData: ReadonlyArray<{ providerId: string }>): boolean {
  return providerData.some((p) => p.providerId === "google.com");
}

/**
 * Organizer status needs both: a Google sign-in AND a place on the admins list. This mirrors the
 * database rules, which enforce the same thing (ARCHITECTURE 2.1), so the screen never offers
 * controls the rules would refuse.
 */
export function isOrganizer(signedInWithGoogle: boolean, listedAsAdmin: boolean): boolean {
  return signedInWithGoogle && listedAsAdmin;
}
