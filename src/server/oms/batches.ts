import "server-only";

import type { Order, ReturnBatch } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col, list } from "./db";

export const listBatches = (uid: string) => list<ReturnBatch>(uid, "returnBatches", "createdAt", 100);

/** Groups every unprocessed return of one courier that is not in a batch yet. */
export async function createBatch(uid: string, courier: string) {
  const returned = await col(uid, "orders").where("status", "==", "returned").get();
  const counter = col(uid, "meta").doc("counters");
  const ref = col(uid, "returnBatches").doc();
  return adminDb().runTransaction(async (tx) => {
    const count = await tx.get(counter);
    const docs = returned.empty ? [] : await tx.getAll(...returned.docs.map((doc) => doc.ref));
    const open = docs.filter((doc) => {
      const order = doc.data() as Order;
      const info = order.returnInfo;
      return info && !info.receivedAt && !info.batchId && order.shipment?.courier === courier;
    });
    if (!open.length) throw new Error("No returns are waiting for this courier.");
    const next = (count.get("batch") ?? 0) + 1;
    const number = `RB-${String(next).padStart(4, "0")}`;
    tx.set(counter, { batch: next }, { merge: true });
    tx.create(ref, { number, courier, createdAt: Date.now(), orderIds: open.map((doc) => doc.id) });
    for (const doc of open) tx.update(doc.ref, { "returnInfo.batchId": ref.id });
    return number;
  });
}
