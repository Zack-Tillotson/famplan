import { push, ref, remove, serverTimestamp, update } from "firebase/database";
import { getClients } from "@/lib/firebase/client";
import { buildOptions, removedOptionIds, voteIdsForOptions, type OptionRow } from "@/lib/polls";
import type { Poll, PollVote } from "@/lib/types";

const base = (eventId: string) => `events/${eventId}`;

/** Creates a poll (FR-015). Any attendee can. */
export async function createPoll(
  eventId: string,
  uid: string,
  name: string,
  question: string,
  optionTexts: string[],
): Promise<void> {
  const { database } = getClients();
  await push(ref(database, `${base(eventId)}/polls`), {
    uid,
    name,
    question,
    options: buildOptions(optionTexts.map((text) => ({ text }))),
    createdAt: serverTimestamp(),
  });
}

/**
 * Edits a poll's question and options (FR-018). Options keep their own IDs, so their votes stay
 * put. Votes for options that were removed are deleted in the same update.
 */
export async function updatePoll(
  eventId: string,
  pollId: string,
  poll: Poll,
  question: string,
  rows: OptionRow[],
  votes: Record<string, PollVote> | null,
): Promise<void> {
  const { database } = getClients();
  const updates: Record<string, unknown> = {
    [`${base(eventId)}/polls/${pollId}/question`]: question,
    [`${base(eventId)}/polls/${pollId}/options`]: buildOptions(rows),
  };
  for (const voteId of voteIdsForOptions(removedOptionIds(poll.options, rows), votes)) {
    updates[`${base(eventId)}/votes/${pollId}/${voteId}`] = null;
  }
  await update(ref(database), updates);
}

/** Deletes a poll and all of its votes in one update (FR-018). */
export async function deletePoll(eventId: string, pollId: string, voteIds: string[]): Promise<void> {
  const { database } = getClients();
  const updates: Record<string, null> = { [`${base(eventId)}/polls/${pollId}`]: null };
  // Votes are removed one by one: the rules let a poll's creator delete each vote, not the node.
  for (const id of voteIds) updates[`${base(eventId)}/votes/${pollId}/${id}`] = null;
  await update(ref(database), updates);
}

/** Casts a vote. There is no limit on how many a person can cast (FR-016). */
export async function castVote(eventId: string, pollId: string, uid: string, optionId: string): Promise<void> {
  const { database } = getClients();
  await push(ref(database, `${base(eventId)}/votes/${pollId}`), {
    uid,
    optionId,
    createdAt: serverTimestamp(),
  });
}

export async function removeVote(eventId: string, pollId: string, voteId: string): Promise<void> {
  const { database } = getClients();
  await remove(ref(database, `${base(eventId)}/votes/${pollId}/${voteId}`));
}
