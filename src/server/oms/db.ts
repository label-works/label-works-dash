import "server-only";

import { adminDb } from "@/server/firebase-admin";

/** Everything in the OMS lives under the store owner's document, which keeps customers isolated. */
export const col = (uid: string, name: string) => adminDb().collection("users").doc(uid).collection(name);

export async function list<T>(uid: string, name: string, orderBy: string, limit = 500) {
  const snapshot = await col(uid, name).orderBy(orderBy, "desc").limit(limit).get();
  return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as T);
}
