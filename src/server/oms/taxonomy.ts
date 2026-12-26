import "server-only";

import { col } from "./db";

export type TaxonomyKind = "categories" | "brands";

export async function listNames(uid: string, kind: TaxonomyKind) {
  const snapshot = await col(uid, kind).orderBy("name").get();
  return snapshot.docs.map((doc) => ({ id: doc.id, name: doc.get("name") as string }));
}

/** The id is made from the name, so the same name cannot be added twice. */
export async function addName(uid: string, kind: TaxonomyKind, name: string) {
  const id = encodeURIComponent(name.toLowerCase()).replaceAll(".", "%2E");
  await col(uid, kind)
    .doc(id)
    .create({ name })
    .catch(() => {
      throw new Error("That name already exists.");
    });
}

export const removeName = (uid: string, kind: TaxonomyKind, id: string) => col(uid, kind).doc(id).delete();
