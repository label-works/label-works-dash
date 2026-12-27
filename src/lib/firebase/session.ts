import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  type UserCredential,
  updateProfile,
} from "firebase/auth";

import { getClientAuth } from "./client";

async function startSession(credential: UserCredential, refresh = false, phone?: string) {
  const idToken = await credential.user.getIdToken(refresh);
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, phone }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Could not start a session.");
  }
  // Full navigation so server components and the Redux store start from the new session.
  window.location.assign("/dashboard/default");
}

export const loginWithEmail = async (email: string, password: string) =>
  startSession(await signInWithEmailAndPassword(getClientAuth(), email, password));

export async function registerWithEmail(name: string, email: string, password: string, phone: string) {
  const credential = await createUserWithEmailAndPassword(getClientAuth(), email, password);
  await updateProfile(credential.user, { displayName: name });
  // Refresh so the session cookie carries the new name.
  await sendEmailVerification(credential.user).catch(() => undefined);
  await startSession(credential, true, phone);
}

export const resetPassword = (email: string) => sendPasswordResetEmail(getClientAuth(), email);

const AUTH_ERRORS: Record<string, string> = {
  "auth/configuration-not-found": "Sign-in is not set up yet. Enable Authentication in the Firebase console.",
  "auth/operation-not-allowed": "This sign-in method is not enabled in the Firebase console.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/email-already-in-use": "An account with this email already exists.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled.",
  "auth/network-request-failed": "Network error. Check your connection.",
};

export function authErrorMessage(error: unknown) {
  const { code, message } = error as { code?: string; message?: string };
  return (code && AUTH_ERRORS[code]) || message || "Something went wrong.";
}

export const loginWithGoogle = async () =>
  startSession(await signInWithPopup(getClientAuth(), new GoogleAuthProvider()));

export async function logout() {
  await fetch("/api/auth/session", { method: "DELETE" });
  window.location.assign("/login");
}
