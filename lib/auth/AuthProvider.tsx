"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { onValue, ref } from "firebase/database";
import { getClients } from "@/lib/firebase/client";
import { hasGoogleProvider, isOrganizer } from "./roles";

export type AuthState = {
  /** User ID, or null until sign-in completes. Visitors are anonymous; organizers use Google. */
  uid: string | null;
  /** True once sign-in has resolved. The UI waits for this before any database or storage call. */
  authReady: boolean;
  /** Organizer: signed in with Google AND listed as `admins/{uid}` (ARCHITECTURE 2.1). */
  isAdmin: boolean;
  /** True once the admin check has read from the database for the current user. */
  adminLoaded: boolean;
  /** Firebase error code when automatic anonymous sign-in failed, otherwise null. */
  authError: string | null;
  /** Signed in with a Google account. */
  isGoogle: boolean;
  /** The Google account's email, when signed in with Google. */
  email: string | null;
  /** Opens the Google sign-in popup. Throws a Firebase error if it fails or is closed. */
  signInWithGoogle: () => Promise<void>;
  /** Signs out. The visitor is then signed in anonymously again. */
  signOutUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  uid: null,
  authReady: false,
  isAdmin: false,
  adminLoaded: false,
  authError: null,
  isGoogle: false,
  email: null,
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
});

/** Pure helper, exported for unit tests: maps a database value to organizer status. */
export function isAdminValue(value: unknown): boolean {
  return value === true;
}

/** Pulls the Firebase error code (for example "auth/operation-not-allowed") out of a thrown error. */
export function authErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "unknown";
}

/** Plain-language explanation of a sign-in failure, for the UI. */
export function describeAuthError(code: string): string {
  switch (code) {
    case "auth/admin-restricted-operation":
    case "auth/operation-not-allowed":
      return "This sign-in method is turned off for the Firebase project. In the Firebase console, open Authentication, then Sign-in method, and enable Anonymous (for visitors) and Google (for organizers). Also check that Settings, then User actions, has Enable create (sign-up) switched on.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "The sign-in window was closed before you finished. Try again when you're ready.";
    case "auth/unauthorized-domain":
      return "This web address isn't allowed to sign in yet. Add it under Authentication, then Settings, then Authorized domains in the Firebase console.";
    case "auth/network-request-failed":
      return "The sign-in request couldn't reach Firebase. Check your connection and try again.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "The Firebase API key in the app's settings isn't valid for this project.";
    default:
      return `Sign-in failed (${code}).`;
  }
}

type AdminCheck = { uid: string; listed: boolean };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // The last admins-list result, tagged with the UID it was read for. Stale results are ignored
  // by comparing UIDs, so nothing has to be reset inside an effect.
  const [adminCheck, setAdminCheck] = useState<AdminCheck | null>(null);

  // Visitors are signed in anonymously and silently. The SDK keeps the session in the browser,
  // so the same device keeps the same user ID. Organizers replace this with a Google sign-in.
  useEffect(() => {
    const { auth } = getClients();
    const unsubscribe = onAuthStateChanged(auth, async (current) => {
      if (current) {
        setUser(current);
        setAuthError(null);
        setAuthReady(true);
        return;
      }
      try {
        await signInAnonymously(auth);
        // onAuthStateChanged fires again with the new user, which sets state above.
      } catch (error) {
        setAuthError(authErrorCode(error));
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Organizer list check: a live listener on this user's own admins entry.
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    const { database } = getClients();
    const unsubscribe = onValue(
      ref(database, `admins/${uid}`),
      (snapshot) => setAdminCheck({ uid, listed: isAdminValue(snapshot.val()) }),
      () => {
        // Rules deny reads we shouldn't have. Treat that as "not on the list".
        setAdminCheck({ uid, listed: false });
      },
    );
    return unsubscribe;
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    const { auth } = getClients();
    const provider = new GoogleAuthProvider();
    // Always let the person choose which Google account to use.
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, provider);
  }, []);

  const signOutUser = useCallback(async () => {
    const { auth } = getClients();
    await signOut(auth);
  }, []);

  const current = adminCheck && user && adminCheck.uid === user.uid ? adminCheck : null;
  const isGoogle = user ? hasGoogleProvider(user.providerData) : false;

  const value = useMemo<AuthState>(
    () => ({
      uid: user?.uid ?? null,
      authReady,
      isAdmin: isOrganizer(isGoogle, current?.listed ?? false),
      adminLoaded: current !== null,
      authError,
      isGoogle,
      email: isGoogle ? (user?.email ?? user?.providerData.find((p) => p.providerId === "google.com")?.email ?? null) : null,
      signInWithGoogle,
      signOutUser,
    }),
    [user, authReady, isGoogle, current, authError, signInWithGoogle, signOutUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
