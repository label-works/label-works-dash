import "server-only";

import type { Movement, Product, ProductInput, Source } from "@/lib/oms/types";
import { adminDb } from "@/server/firebase-admin";

import { col, list } from "./db";

export const listProducts = (uid: string) => list<Product>(uid, "products", "createdAt");
export const listMovements = (uid: string) => list<Movement>(uid, "movements", "at", 30);

export async function getProduct(uid: string, id: string) {
  const doc = await col(uid, "products").doc(id).get();
  return doc.exists ? ({ ...doc.data(), id: doc.id } as Product) : null;
}

export async function createProduct(
  uid: string,
  input: ProductInput,
  onHand: number,
  source: Source = "manual",
  id?: string,
) {
  const ref = id ? col(uid, "products").doc(id) : col(uid, "products").doc();
  const batch = adminDb().batch();
  batch.create(ref, { ...input, onHand, reserved: 0, source, createdAt: Date.now() });
  if (onHand) {
    batch.create(col(uid, "movements").doc(), {
      sku: input.sku,
      name: input.name,
      delta: onHand,
      reason: "Opening stock",
      at: Date.now(),
    });
  }
  await batch.commit();
}

export const updateProduct = (uid: string, id: string, input: Partial<ProductInput>) =>
  col(uid, "products")
    .doc(id)
    .update({ ...input });

export async function deleteProduct(uid: string, id: string) {
  const ref = col(uid, "products").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (doc.get("reserved") > 0) throw new Error("This product is reserved by an open order.");
    tx.delete(ref);
  });
}

export async function adjustStock(uid: string, id: string, delta: number, reason: string) {
  const ref = col(uid, "products").doc(id);
  await adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) throw new Error("Product not found.");
    const next = doc.get("onHand") + delta;
    if (next < doc.get("reserved")) throw new Error("Stock cannot go below the reserved quantity.");
    tx.update(ref, { onHand: next });
    tx.create(col(uid, "movements").doc(), {
      sku: doc.get("sku"),
      name: doc.get("name"),
      delta,
      reason,
      at: Date.now(),
    });
  });
}
