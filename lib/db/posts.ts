import { endBefore, get, limitToLast, orderByKey, push, query, ref, remove, serverTimestamp, set, update } from "firebase/database";
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { getClients } from "@/lib/firebase/client";
import { FEED_PAGE } from "@/lib/feed";
import { resizeToJpeg } from "@/lib/images";
import type { Post, PostPhoto } from "@/lib/types";

const postsPath = (eventId: string) => `events/${eventId}/posts`;

const THUMB_EDGE = 640;
const FULL_EDGE = 2048;

/** Posts a text message (FR-011). */
export async function postMessage(eventId: string, uid: string, name: string, text: string): Promise<void> {
  const { database } = getClients();
  await push(ref(database, postsPath(eventId)), {
    uid,
    name,
    type: "message",
    text,
    createdAt: serverTimestamp(),
  });
}

async function uploadJpeg(path: string, blob: Blob): Promise<string> {
  const { storage } = getClients();
  const fileRef = storageRef(storage, path);
  await uploadBytes(fileRef, blob, {
    contentType: "image/jpeg",
    cacheControl: "public,max-age=31536000,immutable",
  });
  return getDownloadURL(fileRef);
}

/**
 * Posts a photo (FR-012). Two renditions are made on the device: a thumbnail for the feed and a
 * larger one for the lightbox. If anything fails, no post is written and uploaded files are
 * cleaned up where possible.
 */
export async function postPhoto(eventId: string, uid: string, name: string, file: File): Promise<void> {
  const { database, storage } = getClients();
  // push() without a value only reserves the key, so the file names can use the post's ID.
  const postRef = push(ref(database, postsPath(eventId)));
  const id = postRef.key as string;
  const base = `events/${eventId}/posts/${uid}/${id}`;
  const thumbPath = `${base}_thumb.jpg`;
  const fullPath = `${base}_full.jpg`;

  const [thumb, full] = await Promise.all([resizeToJpeg(file, THUMB_EDGE, 0.8), resizeToJpeg(file, FULL_EDGE, 0.82)]);
  const uploaded: string[] = [];
  try {
    const thumbUrl = await uploadJpeg(thumbPath, thumb.blob);
    uploaded.push(thumbPath);
    const fullUrl = await uploadJpeg(fullPath, full.blob);
    uploaded.push(fullPath);
    const photo: PostPhoto = { thumbPath, fullPath, thumbUrl, fullUrl, width: full.width, height: full.height };
    await set(postRef, { uid, name, type: "photo", photo, createdAt: serverTimestamp() });
  } catch (error) {
    await Promise.allSettled(uploaded.map((p) => deleteObject(storageRef(storage, p))));
    throw error;
  }
}

/** Edits a message's text (FR-014). Photos can't be edited, only deleted. */
export async function editMessage(eventId: string, postId: string, text: string): Promise<void> {
  const { database } = getClients();
  await update(ref(database, `${postsPath(eventId)}/${postId}`), { text, updatedAt: serverTimestamp() });
}

/**
 * Deletes a post (FR-014): the database entry first, so it disappears at once, then its photo
 * files. Storage only lets people delete their own files, so when the organizer deletes
 * someone else's photo the files stay behind for console cleanup (ARCHITECTURE 2.1). The
 * return value says whether files were left.
 */
export async function deletePost(eventId: string, postId: string, post: Post): Promise<{ filesLeftBehind: boolean }> {
  const { database, storage } = getClients();
  await remove(ref(database, `${postsPath(eventId)}/${postId}`));
  if (!post.photo) return { filesLeftBehind: false };
  const results = await Promise.allSettled(
    [post.photo.thumbPath, post.photo.fullPath].map((p) => deleteObject(storageRef(storage, p))),
  );
  return { filesLeftBehind: results.some((r) => r.status === "rejected") };
}

/** Fetches one page of posts older than the given key (for "Load older"). */
export async function loadOlderPosts(eventId: string, beforeKey: string): Promise<Record<string, Post>> {
  const { database } = getClients();
  const snap = await get(
    query(ref(database, postsPath(eventId)), orderByKey(), endBefore(beforeKey), limitToLast(FEED_PAGE)),
  );
  return (snap.val() as Record<string, Post> | null) ?? {};
}
