import { ref, remove, serverTimestamp, set } from "firebase/database";
import { getClients } from "@/lib/firebase/client";
import type { RsvpStatus } from "@/lib/types";

export type RsvpInput = { name: string; status: RsvpStatus; headcount: number };

/**
 * Saves a reply (FR-003). One reply per person: the key is the user ID, so saving again replaces
 * it. The organizer passes another person's ID to change theirs. A headcount is stored only when
 * attending.
 */
export async function saveRsvp(eventId: string, uid: string, input: RsvpInput): Promise<void> {
  const { database } = getClients();
  const value: Record<string, unknown> = {
    name: input.name,
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (input.status === "attending") value.headcount = input.headcount;
  await set(ref(database, `events/${eventId}/rsvps/${uid}`), value);
}

export async function removeRsvp(eventId: string, uid: string): Promise<void> {
  const { database } = getClients();
  await remove(ref(database, `events/${eventId}/rsvps/${uid}`));
}
