import { ENABLE_FIREBASE, FIREBASE_CONFIG } from "./config";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export function getFirebase() {
  if (!ENABLE_FIREBASE) return null;
  if (!getApps().length) {
    initializeApp(FIREBASE_CONFIG);
  }
  const auth = getAuth();
  const db = getFirestore();
  const google = new GoogleAuthProvider();
  return { auth, db, google } as const;
}
