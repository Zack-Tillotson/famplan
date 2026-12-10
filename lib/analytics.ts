"use client";

import { initializeAnalytics, isSupported, logEvent, type Analytics } from "firebase/analytics";
import { analyticsEnabled, getClients } from "@/lib/firebase/client";

// Usage analytics (Firebase Analytics). What we send and what we never send:
// - Never an event ID, name, message, poll text, or anything a family member typed.
// - Page addresses are sent as paths only (for example "/e/"), so the event ID in the link,
//   which is the access secret, never reaches Google. ARCHITECTURE 7.3 describes the trade-off.
// - Only small fixed values: theme IDs, section names, counts and "message" or "photo".

let analytics: Analytics | null = null;
let starting: Promise<void> | null = null;

/** Turns analytics on once per visit. Does nothing outside production or where unsupported. */
export function startAnalytics(): Promise<void> {
  if (!analyticsEnabled) return Promise.resolve();
  if (!starting) {
    starting = (async () => {
      if (!(await isSupported())) return;
      const { app } = getClients();
      // send_page_view is off: we send page_view ourselves, with a path that has no query string.
      // page_location is pinned to the site root, so Google's default for every other event can't
      // pick up the full event URL (with its ID) from the address bar.
      analytics = initializeAnalytics(app, {
        config: { send_page_view: false, page_location: `${window.location.origin}/` },
      });
    })().catch(() => {
      // Analytics is never allowed to break the app.
    });
  }
  return starting;
}

type Params = Record<string, string | number | boolean>;

function send(name: string, params: Params = {}) {
  if (!analytics) return;
  try {
    logEvent(analytics, name, params);
  } catch {
    // Ignore: analytics is optional.
  }
}

/** Keeps only the path: drops any query string or fragment, so event IDs can't leak. */
export function cleanPath(path: string): string {
  return path.split("?")[0].split("#")[0] || "/";
}

/** Page views by path only. Pass the pathname, never a full URL with a query string. */
export function trackPageView(path: string) {
  const clean = cleanPath(path);
  send("page_view", { page_path: clean, page_location: `${window.location.origin}${clean}`, page_title: document.title });
}

export const track = {
  section: (section: "overview" | "potluck" | "messages" | "polls") => send("section_view", { section }),
  shareOpened: () => send("share_opened"),
  linkCopied: () => send("share_link_copied"),
  shareSheet: () => send("share_sheet_used"),
  eventCreated: (theme: string, hasCover: boolean) => send("event_created", { theme, has_cover: hasCover }),
  eventEdited: (theme: string) => send("event_edited", { theme }),
  eventDeleted: () => send("event_deleted"),
  rsvp: (status: "attending" | "not_attending", headcount: number) =>
    send("rsvp_saved", { status, headcount: status === "attending" ? headcount : 0 }),
  potluckItemAdded: (kind: "suggested" | "custom") => send("potluck_item_added", { kind }),
  potluckSignUp: (quantity: number) => send("potluck_signed_up", { quantity }),
  postCreated: (type: "message" | "photo") => send("post_created", { type }),
  pollCreated: (optionCount: number) => send("poll_created", { option_count: optionCount }),
  voteCast: () => send("vote_cast"),
};
