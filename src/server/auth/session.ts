import "server-only";

import { cache } from "react";

import { cookies } from "next/headers";

import type { SessionUser } from "@/lib/redux/slices/auth-slice";
import { adminAuth, adminDb, isAdminConfigured } from "@/server/firebase-admin";

export const SESSION_COOKIE = "session";

/** Admins come from the environment and must own the address, so nobody can claim it by signing up first. */
function isAdminEmail(email: string | undefined, verified: boolean | undefined) {
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((value) => value.trim().toLowerCase());
  // Local testing may use a placeholder address that cannot be verified.
  const trusted = verified === true || process.env.NODE_ENV === "development";
  return Boolean(trusted && email && admins.includes(email.toLowerCase()));
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Read cookies first so every page using this stays dynamic, even when built without keys.
  const cookieStore = await cookies();
  if (!isAdminConfigured) {
    // Lets the UI be previewed before Firebase keys exist. Never applies in production.
    return process.env.NODE_ENV === "development"
      ? {
          uid: "dev-preview",
          name: "Dev Preview",
          email: "Firebase not configured",
          avatar: "",
          role: "admin",
          status: "verified",
          phone: "",
        }
      : null;
  }
  const cookie = cookieStore.get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  try {
    const token = await adminAuth().verifySessionCookie(cookie, true);
    const profile = await adminDb().collection("users").doc(token.uid).get();
    const role = isAdminEmail(token.email, token.email_verified) ? "admin" : "customer";
    return {
      uid: token.uid,
      name: profile.get("name") || token.name || token.email?.split("@")[0] || "User",
      email: token.email ?? "",
      avatar: token.picture ?? "",
      role,
      status: role === "admin" ? "verified" : (profile.get("status") ?? "pending"),
      phone: profile.get("phone") ?? "",
    };
  } catch (error) {
    console.error("Session check failed", error);
    return null;
  }
});

/** A signed-in user who may use the product: an admin or a verified customer. */
export async function getActiveUser() {
  const user = await getSessionUser();
  return user?.status === "verified" ? user : null;
}

export async function getAdminUser() {
  const user = await getSessionUser();
  return user?.role === "admin" ? user : null;
}
