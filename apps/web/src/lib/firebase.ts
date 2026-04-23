/**
 * Firebase Web SDK — Auth only. No Storage / Firestore client use here
 * (backend owns all data ops through Admin SDK). Spark / free plan.
 */
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  setPersistence,
  browserLocalPersistence,
  type Auth,
} from "firebase/auth";

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app: FirebaseApp = getApps()[0] ?? initializeApp(cfg);
export const auth: Auth = getAuth(app);
void setPersistence(auth, browserLocalPersistence);

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: "select_account" });

export const signInWithGoogle = () => signInWithPopup(auth, google);
export const signInEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);
export const signUpEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);
export const signOut = () => fbSignOut(auth);
