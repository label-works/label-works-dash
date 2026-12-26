import "server-only";

import type { Connection, Provider } from "@/lib/integrations";
import type { ProductInput, Source, SyncLog } from "@/lib/oms/types";
import { normalizePhone } from "@/lib/phone";
import { decrypt, encrypt } from "@/server/crypto";

import { col, list } from "./db";
import { createOrder, type NewOrder } from "./orders";
import { createProduct, updateProduct } from "./products";
import { safeFetchJson } from "./safe-fetch";
import { fetchShopify } from "./shopify";
import { fetchWooCommerce } from "./woocommerce";

export type StoreSource = Exclude<Source, "manual" | "pos">;

export interface Credentials {
  url: string;
  key: string;
  secret: string;
}

export interface StoreData {
  products: { id: string; stock: number; data: ProductInput }[];
  orders: { id: string; at: number; data: NewOrder }[];
}

export const listSyncs = (uid: string) => list<SyncLog>(uid, "syncs", "at", 50);

export async function listConnections(uid: string): Promise<Connection[]> {
  const snapshot = await col(uid, "integrations").get();
  return snapshot.docs.map((doc) => ({
    provider: doc.id,
    url: doc.get("url") ?? "",
    connectedAt: doc.get("connectedAt") ?? 0,
    lastTest: doc.get("lastTest") ?? null,
  }));
}

/** Saves credentials. Every field except the address is encrypted. */
export async function saveConnection(uid: string, provider: Provider, values: Record<string, string>) {
  const fields: Record<string, string> = {};
  for (const field of provider.fields) {
    if (field.name !== "url") fields[field.name] = encrypt(values[field.name]);
  }
  await col(uid, "integrations")
    .doc(provider.id)
    .set({ url: values.url ?? "", fields, connectedAt: Date.now(), lastTest: null });
}

async function readCredentials(uid: string, id: string): Promise<Credentials> {
  const doc = await col(uid, "integrations").doc(id).get();
  if (!doc.exists) throw new Error("This integration is not connected.");
  const read = (name: string) => {
    const value = doc.get(`fields.${name}`) ?? doc.get(name);
    return value ? decrypt(value) : "";
  };
  return { url: doc.get("url") ?? "", key: read("key"), secret: read("secret") };
}

/** One entry per provider that can talk to its service. Add courier and marketplace adapters here. */
const testers: Record<string, (credentials: Credentials) => Promise<unknown>> = {
  shopify: (credentials) => fetchShopify(credentials, true),
  woocommerce: (credentials) => fetchWooCommerce(credentials, true),
  custom: ({ url, secret }) => safeFetchJson(new URL(url), { headers: { Authorization: `Bearer ${secret}` } }),
};

export async function testConnection(uid: string, id: string) {
  const credentials = await readCredentials(uid, id);
  const tester = testers[id];
  if (!tester) throw new Error("Credentials are saved. The adapter for this service is not built yet.");
  let result = { ok: true, message: "Connection works.", at: Date.now() };
  try {
    await tester(credentials);
  } catch (error) {
    result = { ok: false, message: error instanceof Error ? error.message : "Connection failed.", at: Date.now() };
  }
  await col(uid, "integrations").doc(id).update({ lastTest: result });
  return result;
}

export const disconnect = (uid: string, id: string) => col(uid, "integrations").doc(id).delete();

/** Pulls products and recent orders. Stock is only taken from the store the first time a product is seen. */
export async function syncStore(uid: string, source: StoreSource) {
  const log = (ok: boolean, message: string) => col(uid, "syncs").add({ source, ok, message, at: Date.now() });
  try {
    const credentials = await readCredentials(uid, source);
    const store = await (source === "shopify" ? fetchShopify : fetchWooCommerce)(credentials, false);

    let added = 0;
    let updated = 0;
    for (const product of store.products) {
      const existing = await col(uid, "products").doc(product.id).get();
      if (existing.exists) {
        const { name, price, imageUrl } = product.data;
        await updateProduct(uid, product.id, { name, price, imageUrl });
        updated++;
      } else {
        await createProduct(uid, product.data, product.stock, source, product.id);
        added++;
      }
    }
    let orders = 0;
    for (const order of store.orders) {
      const data = { ...order.data, phone: normalizePhone(order.data.phone) ?? order.data.phone };
      if (await createOrder(uid, data, source, order.id, order.at)) orders++;
    }
    const message = `${added} products added, ${updated} updated, ${orders} new orders.`;
    await log(true, message);
    return message;
  } catch (error) {
    await log(false, error instanceof Error ? error.message : "Sync failed.");
    throw error;
  }
}
