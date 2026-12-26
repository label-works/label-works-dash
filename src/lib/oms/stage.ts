import type { Order } from "./types";

export const STAGES = [
  { id: "new", label: "New" },
  { id: "stock", label: "Stock awaiting" },
  { id: "confirmed", label: "Confirmed" },
  { id: "picklist", label: "Picklist" },
  { id: "packing", label: "Packing center" },
  { id: "booked", label: "Booked" },
  { id: "lor", label: "LOR" },
  { id: "payment", label: "Payment pending" },
  { id: "delivered", label: "Delivered" },
  { id: "returned", label: "Returns" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export type Stage = (typeof STAGES)[number]["id"];

export const stageLabel = (stage: Stage) => STAGES.find((item) => item.id === stage)?.label ?? stage;

/**
 * Where an order is in the warehouse flow. Derived from what has happened to it, so it cannot drift.
 * `available` is free stock per product id; it only matters for new orders.
 */
export function stageOf(order: Order, available: Map<string, number>): Stage {
  if (order.status === "new") {
    const needed = new Map<string, number>();
    for (const item of order.items) needed.set(item.productId, (needed.get(item.productId) ?? 0) + item.qty);
    const short = [...needed].some(([id, qty]) => available.has(id) && qty > (available.get(id) ?? 0));
    return short ? "stock" : "new";
  }
  if (order.status === "confirmed") {
    if (order.packedAt) return "packing";
    return order.picklistId ? "picklist" : "confirmed";
  }
  // Booked has a tracking number; LOR is on a load sheet, handed to the rider.
  if (order.status === "shipped") return order.loadSheetId ? "lor" : "booked";
  if (order.status === "delivered") return order.cashReceived ? "delivered" : "payment";
  return order.status;
}
