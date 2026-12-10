import type { PollOption, PollVote } from "./types";
import { limits } from "./limits";

export type OptionResult = {
  id: string;
  text: string;
  order: number;
  count: number;
  /** Whole-number share of all counted votes, 0 to 100. */
  percent: number;
  /** True for the option(s) with the most votes, once anyone has voted. */
  leading: boolean;
};

export type PollResults = { options: OptionResult[]; total: number };

/**
 * Tallies votes per option (FR-017). Votes for an option that no longer exists are ignored, so
 * editing a poll never produces phantom results.
 */
export function pollResults(
  options: Record<string, PollOption>,
  votes: Record<string, PollVote> | null | undefined,
): PollResults {
  const counts: Record<string, number> = {};
  for (const v of Object.values(votes ?? {})) {
    if (v.optionId in options) counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const max = Math.max(0, ...Object.values(counts));
  const rows = Object.entries(options)
    .map(([id, o]) => ({
      id,
      text: o.text,
      order: o.order,
      count: counts[id] ?? 0,
      percent: total ? Math.round(((counts[id] ?? 0) / total) * 100) : 0,
      leading: max > 0 && (counts[id] ?? 0) === max,
    }))
    .sort((a, b) => a.order - b.order);
  return { options: rows, total };
}

/** The vote IDs a person has cast for one option, newest first, so "remove one" drops the latest. */
export function myVoteIds(
  uid: string,
  optionId: string,
  votes: Record<string, PollVote> | null | undefined,
): string[] {
  return Object.entries(votes ?? {})
    .filter(([, v]) => v.uid === uid && v.optionId === optionId)
    .map(([id]) => id)
    .sort()
    .reverse();
}

export type OptionRow = { id?: string; text: string };

/**
 * Builds the options object for saving. Each row keeps its own ID, so existing votes stay with
 * the right option when others are added, removed or reordered. New rows get the smallest
 * unused ID ("o0".."o19"); order is the row's position.
 */
export function buildOptions(rows: OptionRow[]): Record<string, PollOption> {
  const kept = new Set(rows.map((r) => r.id).filter((id): id is string => Boolean(id)));
  const out: Record<string, PollOption> = {};
  let next = 0;
  rows.forEach((row, order) => {
    let id = row.id;
    if (!id) {
      while (kept.has(`o${next}`)) next += 1;
      id = `o${next}`;
      kept.add(id);
    }
    out[id] = { text: row.text, order };
  });
  return out;
}

/** Option IDs that were in the poll before but are gone from the edited rows. */
export function removedOptionIds(existing: Record<string, PollOption>, rows: OptionRow[]): string[] {
  const kept = new Set(rows.map((r) => r.id).filter(Boolean));
  return Object.keys(existing).filter((id) => !kept.has(id));
}

/** IDs of votes cast for any of the given options, for cleaning up when options are removed. */
export function voteIdsForOptions(
  optionIds: string[],
  votes: Record<string, PollVote> | null | undefined,
): string[] {
  const gone = new Set(optionIds);
  return Object.entries(votes ?? {})
    .filter(([, v]) => gone.has(v.optionId))
    .map(([id]) => id);
}

export type PollDraftResult =
  | { ok: true; question: string; options: string[] }
  | { ok: false; error: string };

/** Validates a poll form: one question and 2 to 20 non-empty options (FR-015). */
export function validatePollDraft(question: string, options: string[]): PollDraftResult {
  const q = question.replace(/\s+/g, " ").trim();
  if (!q) return { ok: false, error: "Add a question" };
  if (q.length > limits.pollQuestionMax) {
    return { ok: false, error: `Keep the question to ${limits.pollQuestionMax} characters or fewer` };
  }
  const cleaned = options.map((o) => o.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (cleaned.length < limits.pollOptionsMin) {
    return { ok: false, error: `Add at least ${limits.pollOptionsMin} options` };
  }
  if (cleaned.length > limits.pollOptionsMax) {
    return { ok: false, error: `Use ${limits.pollOptionsMax} options or fewer` };
  }
  if (cleaned.some((o) => o.length > limits.pollOptionMax)) {
    return { ok: false, error: `Keep each option to ${limits.pollOptionMax} characters or fewer` };
  }
  return { ok: true, question: q, options: cleaned };
}
