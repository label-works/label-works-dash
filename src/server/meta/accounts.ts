import "server-only";

import type { MetaPage } from "@/lib/redux/slices/social-slice";
import { decrypt, encrypt } from "@/server/crypto";
import { adminDb } from "@/server/firebase-admin";

import { graph } from "./graph";

const pagesRef = (uid: string) => adminDb().collection("users").doc(uid).collection("metaPages");

interface GraphPage {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: { id: string; username: string };
}

/** Exchanges the OAuth code and stores every Page the user granted, with its token encrypted. */
export async function connectPages(uid: string, code: string, redirect_uri: string) {
  const app = { client_id: process.env.META_APP_ID ?? "", client_secret: process.env.META_APP_SECRET ?? "" };
  const short = await graph<{ access_token: string }>("oauth/access_token", { ...app, redirect_uri, code });
  const long = await graph<{ access_token: string }>("oauth/access_token", {
    ...app,
    grant_type: "fb_exchange_token",
    fb_exchange_token: short.access_token,
  });
  const { data } = await graph<{ data: GraphPage[] }>("me/accounts", {
    access_token: long.access_token,
    fields: "id,name,access_token,instagram_business_account{id,username}",
    limit: "100",
  });

  const batch = adminDb().batch();
  const existing = await pagesRef(uid).get();
  for (const doc of existing.docs) {
    if (!data.some((page) => page.id === doc.id)) batch.delete(doc.ref);
  }
  for (const page of data) {
    batch.set(pagesRef(uid).doc(page.id), {
      name: page.name,
      token: encrypt(page.access_token),
      instagram: page.instagram_business_account ?? null,
    });
  }
  await batch.commit();
  return data.length;
}

export async function listPages(uid: string): Promise<MetaPage[]> {
  const snapshot = await pagesRef(uid).get();
  return snapshot.docs.map((doc) => ({ id: doc.id, name: doc.get("name"), instagram: doc.get("instagram") }));
}

export async function getPageWithToken(uid: string, pageId: string) {
  const doc = await pagesRef(uid).doc(pageId).get();
  if (!doc.exists) return null;
  return {
    id: doc.id,
    token: decrypt(doc.get("token")),
    instagram: doc.get("instagram") as MetaPage["instagram"],
  };
}
