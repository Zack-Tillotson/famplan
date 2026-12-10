"use client";

import { useEffect, useState } from "react";
import { limitToLast, onValue, orderByKey, query, ref } from "firebase/database";
import { getClients } from "@/lib/firebase/client";

export type DbValue<T> = {
  data: T | null;
  /** True until the first value (or error) arrives for the current path. */
  loading: boolean;
  /** Message from a denied or failed read, otherwise null. */
  error: string | null;
};

export type DbValueOptions = {
  /** Only the newest N children by key (push IDs sort in time order). Used by the feed. */
  limitToLast?: number;
};

type Snap<T> = { key: string; data: T | null; error: string | null };

/**
 * Subscribes to a database path and returns its live value. Pass `enabled: false` until auth is
 * ready. Results are tagged with their path, so a changed path never shows the old path's data.
 */
export function useDbValue<T>(path: string | null, enabled = true, options: DbValueOptions = {}): DbValue<T> {
  const [snap, setSnap] = useState<Snap<T> | null>(null);
  const limit = options.limitToLast;
  const key = `${path ?? ""}|${limit ?? ""}`;

  useEffect(() => {
    if (!path || !enabled) return;
    const { database } = getClients();
    const target = limit ? query(ref(database, path), orderByKey(), limitToLast(limit)) : ref(database, path);
    return onValue(
      target,
      (s) => setSnap({ key, data: s.val() as T | null, error: null }),
      (e) => setSnap({ key, data: null, error: e.message }),
    );
  }, [path, enabled, limit, key]);

  const current = snap && snap.key === key ? snap : null;
  return {
    data: current?.data ?? null,
    loading: Boolean(path) && enabled && current === null,
    error: current?.error ?? null,
  };
}
