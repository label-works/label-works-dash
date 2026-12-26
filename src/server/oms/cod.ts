import "server-only";

import type { Order, Settlement } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col, list } from "./db";

export const listSettlements = (uid: string) => list<Settlement>(uid, "settlements", "createdAt", 200);

/** Records cash handed over by one rider and marks those orders as paid. */
export async function settle(uid: string, ids: string[], received: number, note: string) {
  const counter = col(uid, "meta").doc("counters");
  const ref = col(uid, "settlements").doc();
  return adminDb().runTransaction(async (tx) => {
    const count = await tx.get(counter);
    const docs = await Promise.all([...new Set(ids)].map((id) => tx.get(col(uid, "orders").doc(id))));
    const orders = docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Order);
    const riderId = orders[0]?.shipment?.riderId;
    for (const order of orders) {
      if (order.status !== "delivered" || order.cashReceived)
        throw new Error("Some of these orders are already settled.");
      if (order.shipment?.riderId !== riderId) throw new Error("Settle one rider at a time.");
    }
    const next = (count.get("settlement") ?? 0) + 1;
    const number = `CR-${String(next).padStart(4, "0")}`;
    tx.set(counter, { settlement: next }, { merge: true });
    tx.create(ref, {
      number,
      riderId,
      riderName: orders[0].shipment?.riderName ?? "",
      createdAt: Date.now(),
      orderNumbers: orders.map((order) => order.number),
      expected: orders.reduce((sum, order) => sum + order.total, 0),
      received,
      note,
    });
    for (const doc of docs) tx.update(doc.ref, { cashReceived: true });
    return number;
  });
}
