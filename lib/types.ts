// Entity shapes as stored in the Realtime Database (ARCHITECTURE 6.2).

export type CoverPhoto = {
  /** Storage path, for reference. */
  path: string;
  /** Download URL shown in the app. */
  url: string;
};

export type EventDetails = {
  title: string;
  /** UTC epoch milliseconds. Shown in America/Denver. */
  startsAt: number;
  location: string;
  description?: string;
  cover?: CoverPhoto;
  /** Event theme ID (theme/eventThemes.ts). Missing on events created before themes existed. */
  theme?: string;
  createdAt: number;
  updatedAt?: number;
};

/** The organizer's light list of events (no content), kept in sync with details. */
export type EventIndexEntry = {
  title: string;
  startsAt: number;
  createdAt: number;
};

export type RsvpStatus = "attending" | "not_attending";

/** One reply per person, keyed by their user ID (PRD FR-003). */
export type Rsvp = {
  name: string;
  status: RsvpStatus;
  /** Only present when attending. */
  headcount?: number;
  updatedAt: number;
};

/** A dish or drink on the potluck list (FR-007 suggested, FR-009 custom). */
export type PotluckItem = {
  name: string;
  /** Suggested quantity. Present on organizer items, absent on custom ones. It's guidance only. */
  quantityNeeded?: number;
  isCustom: boolean;
  /** User ID of whoever added the item. */
  createdBy: string;
  createdAt: number;
};

/** Someone signing up to bring an item (FR-008). Never blocked by the suggested quantity. */
export type PotluckClaim = {
  uid: string;
  name: string;
  itemId: string;
  quantity: number;
  createdAt: number;
  updatedAt?: number;
};

export type PostPhoto = {
  thumbPath: string;
  fullPath: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
};

/** A message or photo in the event feed (FR-011, FR-012). */
export type Post = {
  uid: string;
  name: string;
  type: "message" | "photo";
  /** Messages only. */
  text?: string;
  /** Photos only. */
  photo?: PostPhoto;
  createdAt: number;
  updatedAt?: number;
};

export type PollOption = { text: string; order: number };

/** A poll anyone can create and vote on (FR-015). */
export type Poll = {
  uid: string;
  name: string;
  question: string;
  options: Record<string, PollOption>;
  createdAt: number;
};

/** One vote. There is no limit per person (FR-016). */
export type PollVote = { uid: string; optionId: string; createdAt: number };
