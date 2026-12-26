import { cookies } from "next/headers";

import { z } from "zod";

import { normalizePhone } from "@/lib/phone";
import { SESSION_COOKIE } from "@/server/auth/session";
import { ensureProfile } from "@/server/customers";
import { adminAuth, isAdminConfigured } from "@/server/firebase-admin";

const MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!isAdminConfigured) {
    return Response.json({ error: "Firebase Admin is not configured." }, { status: 503 });
  }
  const body = z
    .object({ idToken: z.string().min(1), phone: z.string().max(20).optional() })
    .safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Missing ID token." }, { status: 400 });

  try {
    const decoded = await adminAuth().verifyIdToken(body.data.idToken, true);
    // Only a fresh sign-in may be exchanged for a long-lived cookie.
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
      return Response.json({ error: "Please sign in again." }, { status: 401 });
    }
    const session = await adminAuth().createSessionCookie(body.data.idToken, { expiresIn: MAX_AGE_MS });
    await ensureProfile(decoded.uid, {
      email: decoded.email ?? "",
      name: decoded.name ?? decoded.email?.split("@")[0] ?? "User",
      phone: normalizePhone(body.data.phone ?? "") ?? undefined,
    });
    (await cookies()).set(SESSION_COOKIE, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MAX_AGE_MS / 1000,
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Sign-in failed", error);
    // gRPC 5 = database not created, 7 = Firestore API disabled.
    if ([5, 7].includes((error as { code?: number }).code ?? 0)) {
      return Response.json({ error: "The database is not set up yet. Create a Firestore database." }, { status: 503 });
    }
    return Response.json({ error: "Could not sign you in. Please try again." }, { status: 401 });
  }
}

export async function DELETE() {
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
