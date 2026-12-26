import "server-only";

import type { Order, OrderItem } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col } from "./db";

export interface PosSale {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  items: OrderItem[];
  deliveryFee: number;
}

function totals(items: OrderItem[]) {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
  return [...map];
}

/** A sale we handle ourselves: handed over now, or reserved for our own delivery later. */
export async function createSale(uid: string, sale: PosSale, handedOver: boolean) {
  const ref = col(uid, "orders").doc();
  const counter = col(uid, "meta").doc("counters");
  return adminDb().runTransaction(async (tx) => {
    const count = await tx.get(counter);
    const products = await Promise.all(
      totals(sale.items).map(async ([id, qty]) => ({ doc: await tx.get(col(uid, "products").doc(id)), qty })),
    );
    const next = (count.get("order") ?? 1000) + 1;
    const number = `LW-${next}`;

    for (const { doc, qty } of products) {
      const data = doc.data();
      if (!data) throw new Error("A product no longer exists.");
      if (data.onHand - data.reserved < qty) throw new Error(`Not enough stock for ${data.name}.`);
      if (handedOver) {
        tx.update(doc.ref, { onHand: data.onHand - qty });
        tx.create(col(uid, "movements").doc(), {
          sku: data.sku,
          name: data.name,
          delta: -qty,
          reason: `POS sale ${number}`,
          at: Date.now(),
        });
      } else {
        tx.update(doc.ref, { reserved: data.reserved + qty });
      }
    }

    tx.set(counter, { order: next }, { merge: true });
    tx.create(ref, {
      ...sale,
      number,
      total: sale.items.reduce((sum, item) => sum + item.price * item.qty, 0) + sale.deliveryFee,
      source: "pos",
      status: handedOver ? "delivered" : "confirmed",
      shipment: null,
      cashReceived: handedOver,
      createdAt: Date.now(),
    });
    return number;
  });
}

/** Our own delivery is done and the cash is in hand. */
export async function completeSale(uid: string, id: string) {
  const ref = col(uid, "orders").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const order = (await tx.get(ref)).data() as Order | undefined;
    if (order?.source !== "pos" || order.status !== "confirmed") throw new Error("This sale has already changed.");
    const products = await Promise.all(
      totals(order.items).map(async ([productId, qty]) => ({
        doc: await tx.get(col(uid, "products").doc(productId)),
        qty,
      })),
    );
    for (const { doc, qty } of products) {
      const data = doc.data();
      if (!data) continue;
      tx.update(doc.ref, { onHand: data.onHand - qty, reserved: Math.max(0, data.reserved - qty) });
      tx.create(col(uid, "movements").doc(), {
        sku: data.sku,
        name: data.name,
        delta: -qty,
        reason: `POS delivery ${order.number}`,
        at: Date.now(),
      });
    }
    tx.update(ref, { status: "delivered", cashReceived: true });
  });
}
