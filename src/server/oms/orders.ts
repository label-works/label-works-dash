import "server-only";

import type { DocumentReference, Transaction } from "firebase-admin/firestore";

import type { Order, OrderItem, OrderStatus, ReturnOutcome, Rider, Source } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { couriers } from "./couriers";
import { col, list } from "./db";

export const listOrders = (uid: string) => list<Order>(uid, "orders", "createdAt");

export async function getOrder(uid: string, id: string) {
  const doc = await col(uid, "orders").doc(id).get();
  return doc.exists ? ({ ...doc.data(), id: doc.id } as Order) : null;
}

export interface NewOrder {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  items: OrderItem[];
  deliveryFee: number;
  instructions?: string;
}

/** Creates an order with the next LW number. A fixed id (store imports) is skipped if it already exists. */
export async function createOrder(
  uid: string,
  input: NewOrder,
  source: Source = "manual",
  id?: string,
  at = Date.now(),
) {
  const ref = id ? col(uid, "orders").doc(id) : col(uid, "orders").doc();
  const counter = col(uid, "meta").doc("counters");
  return adminDb().runTransaction(async (tx) => {
    const [existing, count] = [await tx.get(ref), await tx.get(counter)];
    if (existing.exists) return false;
    const next = (count.get("order") ?? 1000) + 1;
    const total = input.items.reduce((sum, item) => sum + item.price * item.qty, 0) + input.deliveryFee;
    tx.set(counter, { order: next }, { merge: true });
    tx.create(ref, {
      ...input,
      number: `LW-${next}`,
      total,
      source,
      status: "new",
      shipment: null,
      cashReceived: false,
      createdAt: at,
    });
    return true;
  });
}

type StockChange = { onHand: number; reserved: number };

/** Reads every product in the order, then applies the change. Firestore needs all reads first. */
async function moveStock(
  tx: Transaction,
  uid: string,
  order: Order,
  change: (qty: number) => StockChange,
  reason: string,
  checkAvailable = false,
) {
  const totals = new Map<string, number>();
  for (const item of order.items) {
    if (item.productId) totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.qty);
  }
  const rows: { ref: DocumentReference; data: FirebaseFirestore.DocumentData; qty: number }[] = [];
  for (const [productId, qty] of totals) {
    const doc = await tx.get(col(uid, "products").doc(productId));
    const data = doc.data();
    if (!data) continue;
    if (checkAvailable && data.onHand - data.reserved < qty) {
      throw new Error(`Not enough stock for ${data.name} (available ${data.onHand - data.reserved}).`);
    }
    rows.push({ ref: doc.ref, data, qty });
  }
  return () => {
    for (const { ref, data, qty } of rows) {
      const { onHand, reserved } = change(qty);
      tx.update(ref, { onHand: data.onHand + onHand, reserved: Math.max(0, data.reserved + reserved) });
      if (onHand) {
        tx.create(col(uid, "movements").doc(), {
          sku: data.sku,
          name: data.name,
          delta: onHand,
          reason: `${reason} ${order.number}`,
          at: Date.now(),
        });
      }
    }
  };
}

async function transition(
  uid: string,
  id: string,
  from: OrderStatus[],
  apply: (tx: Transaction, order: Order, ref: DocumentReference) => Promise<void>,
) {
  const ref = col(uid, "orders").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const order = { ...doc.data(), id } as Order;
    if (!doc.exists || !from.includes(order.status))
      throw new Error("The order has already changed. Refresh the page.");
    await apply(tx, order, ref);
  });
}

export const confirmOrder = (uid: string, id: string) =>
  transition(uid, id, ["new"], async (tx, order, ref) => {
    const write = await moveStock(tx, uid, order, (qty) => ({ onHand: 0, reserved: qty }), "Reserved", true);
    write();
    tx.update(ref, { status: "confirmed" });
  });

export const cancelOrder = (uid: string, id: string) =>
  transition(uid, id, ["new", "confirmed"], async (tx, order, ref) => {
    if (order.status === "confirmed") {
      (await moveStock(tx, uid, order, (qty) => ({ onHand: 0, reserved: -qty }), "Cancelled"))();
    }
    tx.update(ref, { status: "cancelled" });
  });

export const bookShipment = (uid: string, id: string, riderId: string) =>
  transition(uid, id, ["confirmed"], async (tx, order, ref) => {
    const rider = await tx.get(col(uid, "riders").doc(riderId));
    if (!rider.exists || !rider.get("active")) throw new Error("Choose an active rider.");
    const write = await moveStock(tx, uid, order, (qty) => ({ onHand: -qty, reserved: -qty }), "Shipped");
    const shipment = await couriers["private-rider"].book(order, { ...rider.data(), id: riderId } as Rider);
    write();
    tx.update(ref, { status: "shipped", shipment });
  });

export const markDelivered = (uid: string, id: string) =>
  transition(uid, id, ["shipped"], async (tx, _order, ref) => {
    tx.update(ref, { status: "delivered" });
  });

/** Starts a return. Stock is only touched once the parcel is physically received. */
export const startReturn = (uid: string, id: string, reason: string) =>
  transition(uid, id, ["shipped", "delivered"], async (tx, order, ref) => {
    tx.update(ref, {
      status: "returned",
      returnInfo: { reason, startedAt: Date.now(), receivedAt: null, damaged: false, refundDue: order.cashReceived },
    });
  });

/** Only a verified parcel goes back into stock. Damaged and missing ones open a claim. */
export const receiveReturn = (uid: string, id: string, outcome: ReturnOutcome) =>
  transition(uid, id, ["returned"], async (tx, order, ref) => {
    if (!order.returnInfo || order.returnInfo.receivedAt) throw new Error(`${order.number} is already processed.`);
    if (outcome === "verified") {
      (await moveStock(tx, uid, order, (qty) => ({ onHand: qty, reserved: 0 }), "Returned"))();
    }
    tx.update(ref, {
      "returnInfo.receivedAt": Date.now(),
      "returnInfo.outcome": outcome,
      "returnInfo.damaged": outcome === "damaged",
      ...(outcome !== "verified" && { "returnInfo.claim": "open" }),
    });
  });

export const settleClaim = (uid: string, id: string) =>
  transition(uid, id, ["returned"], async (tx, _order, ref) => {
    tx.update(ref, { "returnInfo.claim": "settled" });
  });

export const markRefunded = (uid: string, id: string) =>
  transition(uid, id, ["returned"], async (tx, _order, ref) => {
    tx.update(ref, { "returnInfo.refundDue": false });
  });
