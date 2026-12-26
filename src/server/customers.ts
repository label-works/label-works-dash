import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { DEV_OTP } from "@/lib/dev-otp";
import type { AccountStatus } from "@/lib/redux/slices/auth-slice";
import { adminDb } from "@/server/firebase-admin";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

const OTP_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export interface Customer {
  uid: string;
  name: string;
  email: string;
  phone: string;
  status: AccountStatus;
  createdAt: string;
}

const users = () => adminDb().collection("users");

function hashOtp(uid: string, otp: string) {
  const key = process.env.TOKEN_ENCRYPTION_KEY;
  if (!key) throw new Error("TOKEN_ENCRYPTION_KEY is missing.");
  return createHmac("sha256", key).update(`${uid}:${otp}`).digest("hex");
}

/** Creates the profile on first sign-in. The phone can only be set once, so the admin sees what gets the OTP. */
export async function ensureProfile(uid: string, data: { email: string; name: string; phone?: string }) {
  const ref = users().doc(uid);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) {
      tx.set(ref, {
        email: data.email,
        name: data.name,
        phone: data.phone ?? "",
        status: "pending",
        createdAt: FieldValue.serverTimestamp(),
      });
    } else if (data.phone && !doc.get("phone")) {
      tx.update(ref, { phone: data.phone });
    }
  });
}

export async function listCustomers(): Promise<Customer[]> {
  const snapshot = await users().orderBy("createdAt", "desc").limit(200).get();
  return snapshot.docs.map((doc) => ({
    uid: doc.id,
    name: doc.get("name") ?? "",
    email: doc.get("email") ?? "",
    phone: doc.get("phone") ?? "",
    status: doc.get("status") ?? "pending",
    createdAt: doc.get("createdAt")?.toDate().toISOString() ?? "",
  }));
}

/** Approves (or re-issues) and returns the plain OTP once. Only its hash is stored. */
export async function issueOtp(uid: string) {
  const ref = users().doc(uid);
  const otp = String(randomInt(0, 1_000_000)).padStart(6, "0");
  return adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const status = doc.get("status");
    if (status !== "pending" && status !== "approved") throw new Error("This request is no longer open.");
    if (!doc.get("phone")) throw new Error("The customer has not added a phone number yet.");
    tx.update(ref, {
      status: "approved",
      otpHash: hashOtp(uid, otp),
      otpExpiresAt: Date.now() + OTP_TTL_MS,
      otpAttempts: 0,
    });
    return { otp, phone: doc.get("phone") as string, name: doc.get("name") as string };
  });
}

export async function setStatus(uid: string, status: "pending" | "rejected" | "suspended") {
  await users().doc(uid).update({
    status,
    otpHash: FieldValue.delete(),
    otpExpiresAt: FieldValue.delete(),
    otpAttempts: FieldValue.delete(),
  });
}

/** Returns an error message, or null once the account is verified. */
export async function verifyOtp(uid: string, otp: string) {
  const ref = users().doc(uid);
  return adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const status = doc.get("status");
    const isDevCode = otp === DEV_OTP && (status === "pending" || status === "approved");
    if (!isDevCode && status !== "approved") return "Your request has not been approved yet.";
    if (!isDevCode) {
      if (Date.now() > doc.get("otpExpiresAt")) return "This code has expired. Ask us for a new one.";
      if (doc.get("otpAttempts") >= MAX_ATTEMPTS) return "Too many wrong attempts. Ask us for a new code.";
      const expected = Buffer.from(doc.get("otpHash"), "hex");
      if (!timingSafeEqual(expected, Buffer.from(hashOtp(uid, otp), "hex"))) {
        tx.update(ref, { otpAttempts: FieldValue.increment(1) });
        return "Incorrect code.";
      }
    }
    tx.update(ref, {
      status: "verified",
      verifiedAt: FieldValue.serverTimestamp(),
      otpHash: FieldValue.delete(),
      otpExpiresAt: FieldValue.delete(),
      otpAttempts: FieldValue.delete(),
    });
    return null;
  });
}
