import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import type { Order, Picklist } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col, list } from "./db";
import { randomBytes } from "node:crypto";

/** Token -> owner lookup, so a shared link works without signing in. */
const links = () => adminDb().collection("picklistLinks");

export const listPicklists = (uid: string) => list<Picklist>(uid, "picklists", "createdAt", 100);

export async function createPicklist(uid: string, storeName: string, ids: string[]) {
  const ref = col(uid, "picklists").doc();
  const counter = col(uid, "meta").doc("counters");
  const token = randomBytes(24).toString("hex");

  return adminDb().runTransaction(async (tx) => {
    const count = await tx.get(counter);
    const docs = await Promise.all([...new Set(ids)].map((id) => tx.get(col(uid, "orders").doc(id))));
    const orders = docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Order);
    for (const order of orders) {
      if (order.status !== "confirmed") throw new Error("Only confirmed orders can be picked.");
      if (order.picklistId) throw new Error(`${order.number} is already on a picklist.`);
    }

    const items = new Map<string, Picklist["items"][number]>();
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.productId || item.name;
        const line = items.get(key) ?? { sku: item.sku, name: item.name, imageUrl: "", qty: 0, orders: [] };
        line.qty += item.qty;
        line.orders.push(`${order.number} × ${item.qty}`);
        items.set(key, line);
      }
    }
    for (const [key, line] of items) {
      if (key === line.name) continue;
      const product = await tx.get(col(uid, "products").doc(key));
      line.imageUrl = product.get("imageUrl") ?? "";
    }

    const next = (count.get("picklist") ?? 0) + 1;
    const number = `PL-${String(next).padStart(4, "0")}`;
    const lines = [...items.values()].sort((a, b) => a.sku.localeCompare(b.sku));
    tx.set(counter, { picklist: next }, { merge: true });
    tx.create(ref, {
      number,
      token,
      linkEnabled: true,
      storeName,
      createdAt: Date.now(),
      lastPrintedAt: null,
      printCount: 0,
      packedAt: null,
      units: lines.reduce((sum, line) => sum + line.qty, 0),
      items: lines,
      orders: orders.map((order) => ({
        id: order.id,
        number: order.number,
        customerName: order.customerName,
        // The page is shareable, so only the end of the phone number and no street address.
        phone: `•••• ${order.phone.slice(-4)}`,
        city: order.city,
        instructions: order.instructions ?? "",
        amount: order.total,
        lines: order.items.map((item) => `${item.qty} × ${item.name}`),
      })),
    });
    tx.create(links().doc(token), { uid, picklistId: ref.id });
    for (const doc of docs) tx.update(doc.ref, { picklistId: ref.id });
    return number;
  });
}

/** Public read. Also returns which orders were cancelled after the list was made. */
export async function getSharedPicklist(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const link = await links().doc(token).get();
  if (!link.exists) return null;
  const uid = link.get("uid") as string;
  const doc = await col(uid, "picklists").doc(link.get("picklistId")).get();
  const picklist = { ...doc.data(), id: doc.id } as Picklist;
  if (!doc.exists || !picklist.linkEnabled) return null;
  const orders = await adminDb().getAll(...picklist.orders.map((order) => col(uid, "orders").doc(order.id)));
  const cancelled = new Set(orders.filter((order) => order.get("status") === "cancelled").map((order) => order.id));
  return { picklist, cancelled };
}

export async function recordPrint(token: string) {
  const shared = await getSharedPicklist(token);
  if (!shared) return;
  const link = await links().doc(token).get();
  await col(link.get("uid"), "picklists")
    .doc(shared.picklist.id)
    .update({ lastPrintedAt: Date.now(), printCount: FieldValue.increment(1) });
}

export async function markPicklistPacked(uid: string, id: string) {
  const ref = col(uid, "picklists").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists || doc.get("packedAt")) throw new Error("This picklist is already packed.");
    const orders = await Promise.all(
      (doc.get("orders") as Picklist["orders"]).map((order) => tx.get(col(uid, "orders").doc(order.id))),
    );
    for (const order of orders) {
      if (order.get("status") === "confirmed") tx.update(order.ref, { packedAt: Date.now() });
    }
    tx.update(ref, { packedAt: Date.now() });
  });
}

/** Only unpacked lists can be deleted. Their orders become available for a new list. */
export async function deletePicklist(uid: string, id: string) {
  const ref = col(uid, "picklists").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists || doc.get("packedAt")) throw new Error("A packed picklist cannot be deleted.");
    const orders = await Promise.all(
      (doc.get("orders") as Picklist["orders"]).map((order) => tx.get(col(uid, "orders").doc(order.id))),
    );
    for (const order of orders) {
      if (order.exists) tx.update(order.ref, { picklistId: FieldValue.delete() });
    }
    tx.delete(links().doc(doc.get("token")));
    tx.delete(ref);
  });
}

export const setLinkEnabled = (uid: string, id: string, enabled: boolean) =>
  col(uid, "picklists").doc(id).update({ linkEnabled: enabled });
