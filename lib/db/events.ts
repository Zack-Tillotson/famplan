import { ref, serverTimestamp, update } from "firebase/database";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { getClients } from "@/lib/firebase/client";
import { resizeToJpeg } from "@/lib/images";
import type { EventFormValues } from "@/lib/schemas";
import { denverToEpochMs } from "@/lib/time";
import type { CoverPhoto } from "@/lib/types";

/** Longest edge of the stored cover photo (ARCHITECTURE 5.6). */
const COVER_MAX_EDGE = 1600;

export type CoverChange =
  | { kind: "keep" }
  | { kind: "remove" }
  | { kind: "replace"; file: File };

export function newEventId(): string {
  return crypto.randomUUID();
}

/**
 * Uploads a cover photo under events/{id}/cover/ with a unique name. Storage rules make cover
 * files create-only, so a new name is used every time instead of overwriting.
 */
async function uploadCover(eventId: string, file: File): Promise<CoverPhoto> {
  const { storage } = getClients();
  const { blob } = await resizeToJpeg(file, COVER_MAX_EDGE);
  const path = `events/${eventId}/cover/cover-${Date.now()}.jpg`;
  const fileRef = storageRef(storage, path);
  await uploadBytes(fileRef, blob, {
    contentType: "image/jpeg",
    cacheControl: "public,max-age=31536000,immutable",
  });
  return { path, url: await getDownloadURL(fileRef) };
}

/**
 * Creates an event (FR-001). Details and the organizer's index entry are written in one atomic
 * update, so an event never exists without its index entry. Returns the new event's UUID.
 */
export async function createEvent(values: EventFormValues, coverFile: File | null): Promise<string> {
  const { database } = getClients();
  const id = newEventId();
  const startsAt = denverToEpochMs(values.date, values.time);
  const cover = coverFile ? await uploadCover(id, coverFile) : null;

  const details: Record<string, unknown> = {
    title: values.title,
    startsAt,
    location: values.location,
    theme: values.theme,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (values.description) details.description = values.description;
  if (cover) details.cover = cover;

  await update(ref(database), {
    [`events/${id}/details`]: details,
    [`eventIndex/${id}`]: { title: values.title, startsAt, createdAt: serverTimestamp() },
  });
  return id;
}

/** Edits an event (FR-004). The index entry is kept in step with the title and date. */
export async function updateEvent(
  id: string,
  values: EventFormValues,
  cover: CoverChange,
): Promise<void> {
  const { database } = getClients();
  const startsAt = denverToEpochMs(values.date, values.time);

  const updates: Record<string, unknown> = {
    [`events/${id}/details/title`]: values.title,
    [`events/${id}/details/startsAt`]: startsAt,
    [`events/${id}/details/location`]: values.location,
    [`events/${id}/details/description`]: values.description || null,
    [`events/${id}/details/theme`]: values.theme,
    [`events/${id}/details/updatedAt`]: serverTimestamp(),
    [`eventIndex/${id}/title`]: values.title,
    [`eventIndex/${id}/startsAt`]: startsAt,
  };
  if (cover.kind === "replace") {
    updates[`events/${id}/details/cover`] = await uploadCover(id, cover.file);
  } else if (cover.kind === "remove") {
    updates[`events/${id}/details/cover`] = null;
  }
  await update(ref(database), updates);
}

/**
 * Deletes an event permanently (FR-004): everything under it and its index entry, atomically.
 * Cover files are not removed: storage rules don't let the app delete files it doesn't own, so
 * leftovers are cleaned up in the Firebase console (ARCHITECTURE 2.1).
 */
export async function deleteEvent(id: string): Promise<void> {
  const { database } = getClients();
  await update(ref(database), {
    [`events/${id}`]: null,
    [`eventIndex/${id}`]: null,
  });
}
