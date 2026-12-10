"use client";

import { useSyncExternalStore } from "react";
import { cleanName } from "@/lib/validation";

// The display name is remembered on this device (FR-023). localStorage can be blocked
// (private windows, site data off), so every access is wrapped and a memory copy backs it up.
const KEY = "famplan.displayName";
const listeners = new Set<() => void>();
let memory: string | null = null;

function read(): string {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function write(name: string) {
  memory = name;
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    // Storage is unavailable; the name lasts for this visit only.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The remembered display name and a setter. Empty until the user has given one. */
export function useDisplayName(): { name: string; setName: (name: string) => void } {
  // Server snapshot is empty: the static build never knows the visitor's name.
  const name = useSyncExternalStore(subscribe, read, () => "");
  return { name, setName: (value) => write(cleanName(value)) };
}
