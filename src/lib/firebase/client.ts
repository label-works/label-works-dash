import { getApp, getApps, initializeApp } from "firebase/app";
import { browserPopupRedirectResolver, getAuth, initializeAuth, inMemoryPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Browser only. The server session cookie is the source of truth, so nothing is persisted client side. */
export function getClientAuth() {
  if (!firebaseConfig.apiKey) {
    throw new Error("Firebase is not configured. Add the NEXT_PUBLIC_FIREBASE_* values to .env.local.");
  }
  if (getApps().length) return getAuth(getApp());
  // initializeAuth leaves popups out unless a resolver is given; without it Google sign-in fails.
  return initializeAuth(initializeApp(firebaseConfig), {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
}
