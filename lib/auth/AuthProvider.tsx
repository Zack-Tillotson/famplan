"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInAnonymously, type User } from "firebase/auth";
import { onValue, ref } from "firebase/database";
import { getClients } from "@/lib/firebase/client";

export type AuthState = {
  /** Anonymous user ID, or null until sign-in completes. */
  uid: string | null;
  /** True once sign-in has resolved. The UI waits for this before any database or storage call. */
  authReady: boolean;
  /** True when `admins/{uid}` is `true` in the database (ARCHITECTURE 5.4). */
  isAdmin: boolean;
  /** True once the admin check has read from the database for the current user. */
  adminLoaded: boolean;
  /** Firebase error code when anonymous sign-in failed, otherwise null. */
  authError: string | null;
};

const AuthContext = createContext<AuthState>({
  uid: null,
  authReady: false,
  isAdmin: false,
  adminLoaded: false,
  authError: null,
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
      return "Anonymous sign-in is turned off for this Firebase project. In the Firebase console, open Authentication, then Sign-in method, and enable Anonymous. Also check that Settings, then User actions, has Enable create (sign-up) switched on.";
    case "auth/network-request-failed":
      return "The sign-in request couldn't reach Firebase. Check your connection and reload.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "The Firebase API key in the app's settings isn't valid for this project.";
    default:
      return `Sign-in failed (${code}).`;
  }
}

type AdminCheck = { uid: string; isAdmin: boolean };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // The last admin result, tagged with the UID it was read for. Stale results are ignored
  // by comparing UIDs, so nothing has to be reset inside an effect.
  const [adminCheck, setAdminCheck] = useState<AdminCheck | null>(null);

  // Sign in anonymously when there is no session. The SDK keeps the session in the browser,
  // so the same device keeps the same user ID across visits.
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

  // Organizer check: a live listener on this user's own admins entry.
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    const { database } = getClients();
    const unsubscribe = onValue(
      ref(database, `admins/${uid}`),
      (snapshot) => setAdminCheck({ uid, isAdmin: isAdminValue(snapshot.val()) }),
      () => {
        // Rules deny reads we shouldn't have. Treat that as "not an organizer".
        setAdminCheck({ uid, isAdmin: false });
      },
    );
    return unsubscribe;
  }, [user]);

  const current = adminCheck && user && adminCheck.uid === user.uid ? adminCheck : null;

  const value: AuthState = {
    uid: user?.uid ?? null,
    authReady,
    isAdmin: current?.isAdmin ?? false,
    adminLoaded: current !== null,
    authError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
