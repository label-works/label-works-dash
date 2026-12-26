import "server-only";

import type { LoadSheet, Order } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col, list } from "./db";
import { bookShipment, getOrder } from "./orders";

export const listLoadSheets = (uid: string) => list<LoadSheet>(uid, "loadSheets", "createdAt", 100);

export async function getLoadSheet(uid: string, id: string) {
  const doc = await col(uid, "loadSheets").doc(id).get();
  return doc.exists ? ({ ...doc.data(), id: doc.id } as LoadSheet) : null;
}

export async function markPacked(uid: string, ids: string[]) {
  await adminDb().runTransaction(async (tx) => {
    const docs = await Promise.all(ids.map((id) => tx.get(col(uid, "orders").doc(id))));
    for (const doc of docs) {
      if (doc.get("status") !== "confirmed") throw new Error("Only confirmed orders can be packed.");
      tx.update(doc.ref, { packedAt: Date.now() });
    }
  });
}

/** Hands packed or already booked orders to one rider and records them on a load sheet. */
export async function dispatch(uid: string, ids: string[], riderId: string) {
  const booked: Order[] = [];
  let failure = "";
  for (const id of ids) {
    try {
      const before = await getOrder(uid, id);
      if (before?.status === "shipped") {
        if (before.loadSheetId) throw new Error(`${before.number} is already on a load sheet.`);
        if (before.shipment?.riderId !== riderId) throw new Error(`${before.number} is booked with another rider.`);
      } else {
        if (!before?.packedAt) throw new Error("Pack the order before dispatching it.");
        await bookShipment(uid, id, riderId);
      }
      booked.push((await getOrder(uid, id)) as Order);
    } catch (error) {
      failure = error instanceof Error ? error.message : "Could not book.";
    }
  }
  if (!booked.length) throw new Error(failure || "Nothing was dispatched.");

  const counter = col(uid, "meta").doc("counters");
  const sheet = col(uid, "loadSheets").doc();
  const number = await adminDb().runTransaction(async (tx) => {
    const next = ((await tx.get(counter)).get("sheet") ?? 0) + 1;
    const label = `LS-${String(next).padStart(4, "0")}`;
    tx.set(counter, { sheet: next }, { merge: true });
    for (const order of booked) tx.update(col(uid, "orders").doc(order.id), { loadSheetId: sheet.id });
    tx.create(sheet, {
      number: label,
      riderName: booked[0].shipment?.riderName ?? "",
      createdAt: Date.now(),
      total: booked.reduce((sum, order) => sum + order.total, 0),
      rows: booked.map((order) => ({
        orderNumber: order.number,
        tracking: order.shipment?.tracking ?? "",
        customerName: order.customerName,
        phone: order.phone,
        address: order.address,
        city: order.city,
        amount: order.total,
      })),
    });
    return label;
  });

  const skipped = ids.length - booked.length;
  return `${number}: ${booked.length} dispatched${skipped ? `, ${skipped} skipped (${failure})` : ""}.`;
}
