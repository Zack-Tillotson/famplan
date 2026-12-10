// Single source for input limits (PRD section 9). Used by the Zod schemas and the UI.
// The database rules in firebase/database.rules.json repeat these values and are
// kept in sync by tests/unit/limits.test.ts.

export const limits = {
  /** File size accepted from the picker, before on-device compression. */
  photoPickMaxBytes: 25 * 1024 * 1024,
  /** Stored size cap after compression; also enforced by storage.rules. */
  photoStoredMaxBytes: 10 * 1024 * 1024,
  eventTitleMax: 200,
  eventLocationMax: 500,
  eventDescriptionMax: 5000,
  messageMax: 5000,
  displayNameMax: 60,
  potluckItemNameMax: 100,
  pollQuestionMax: 300,
  pollOptionMax: 200,
  pollOptionsMin: 2,
  pollOptionsMax: 20,
  countMin: 1,
  countMax: 999,
} as const;
