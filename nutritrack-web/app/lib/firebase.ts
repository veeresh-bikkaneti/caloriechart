// Firebase client init (auth + Firestore).
// Mock keys under Phase 2 — initializeApp does NOT throw on fake-but-well-formed
// config; it fails lazily only on the first auth/db network call. So the app
// loads clean. Real creds land in Phase 5.
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getDatabase, type Database } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
};

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
// Realtime Database — used by app/lib/queries.ts for meals/subscriptions/analytics.
export const rtdb: Database = getDatabase(app);
export default app;
