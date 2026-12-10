import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectDatabaseEmulator, getDatabase, type Database } from "firebase/database";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";

// Public web config from NEXT_PUBLIC_* (see .env.example). These values ship to the browser by
// design, so the security rules are the real protection (ARCHITECTURE 7.3).
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "true";

/** Analytics runs only where this is true (production). Local development never sends data. */
export const analyticsEnabled = process.env.NEXT_PUBLIC_ANALYTICS === "true";

// Local emulator ports match firebase.json.
const EMULATOR = {
  auth: "http://127.0.0.1:9900",
  database: { host: "127.0.0.1", port: 9500 },
  storage: { host: "127.0.0.1", port: 9600 },
};

export type FirebaseClients = {
  app: FirebaseApp;
  auth: Auth;
  database: Database;
  storage: FirebaseStorage;
};

let clients: FirebaseClients | undefined;

/**
 * Returns the Firebase singletons. Created on first call, so nothing touches the network at
 * import time. This is what makes the static build safe to prerender.
 */
export function getClients(): FirebaseClients {
  if (clients) return clients;

  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const database = getDatabase(app);
  const storage = getStorage(app);

  if (useEmulators) {
    connectAuthEmulator(auth, EMULATOR.auth, { disableWarnings: true });
    connectDatabaseEmulator(database, EMULATOR.database.host, EMULATOR.database.port);
    connectStorageEmulator(storage, EMULATOR.storage.host, EMULATOR.storage.port);
  }

  clients = { app, auth, database, storage };
  return clients;
}
