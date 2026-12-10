import { push, ref, serverTimestamp, update } from "firebase/database";
import { getClients } from "@/lib/firebase/client";

const base = (eventId: string) => `events/${eventId}`;

/** Organizer adds a suggested item with a suggested quantity (FR-007). */
export async function addSuggestedItem(
  eventId: string,
  uid: string,
  input: { name: string; quantityNeeded: number },
): Promise<void> {
  const { database } = getClients();
  await push(ref(database, `${base(eventId)}/potluckItems`), {
    name: input.name,
    quantityNeeded: input.quantityNeeded,
    isCustom: false,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}

/** Organizer edits a suggested item's name or suggested quantity (FR-010). */
export async function updateSuggestedItem(
  eventId: string,
  itemId: string,
  input: { name: string; quantityNeeded: number },
): Promise<void> {
  const { database } = getClients();
  await update(ref(database, `${base(eventId)}/potluckItems/${itemId}`), {
    name: input.name,
    quantityNeeded: input.quantityNeeded,
  });
}

/** A custom item's creator (or the organizer) renames it (FR-010). */
export async function renameItem(eventId: string, itemId: string, name: string): Promise<void> {
  const { database } = getClients();
  await update(ref(database, `${base(eventId)}/potluckItems/${itemId}`), { name });
}

/**
 * Attendee adds their own dish (FR-009) and signs up to bring it. Two writes in order: the
 * claim's rule checks that the item already exists, so the item has to be saved first.
 */
export async function addCustomItem(
  eventId: string,
  uid: string,
  input: { name: string; quantity: number; displayName: string },
): Promise<void> {
  const { database } = getClients();
  const itemRef = await push(ref(database, `${base(eventId)}/potluckItems`), {
    name: input.name,
    isCustom: true,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
  await addClaim(eventId, uid, itemRef.key as string, {
    name: input.displayName,
    quantity: input.quantity,
  });
}

/** Signs up to bring an item (FR-008). Never blocked by the suggested quantity. */
export async function addClaim(
  eventId: string,
  uid: string,
  itemId: string,
  input: { name: string; quantity: number },
): Promise<void> {
  const { database } = getClients();
  await push(ref(database, `${base(eventId)}/potluckClaims`), {
    uid,
    name: input.name,
    itemId,
    quantity: input.quantity,
    createdAt: serverTimestamp(),
  });
}

export async function updateClaimQuantity(eventId: string, claimId: string, quantity: number): Promise<void> {
  const { database } = getClients();
  await update(ref(database, `${base(eventId)}/potluckClaims/${claimId}`), {
    quantity,
    updatedAt: serverTimestamp(),
  });
}

export async function removeClaim(eventId: string, claimId: string): Promise<void> {
  const { database } = getClients();
  await update(ref(database), { [`${base(eventId)}/potluckClaims/${claimId}`]: null });
}

/** Removes an item and every sign-up for it in one atomic update (FR-010). */
export async function removeItem(eventId: string, itemId: string, claimIds: string[]): Promise<void> {
  const { database } = getClients();
  const updates: Record<string, null> = { [`${base(eventId)}/potluckItems/${itemId}`]: null };
  for (const id of claimIds) updates[`${base(eventId)}/potluckClaims/${id}`] = null;
  await update(ref(database), updates);
}
