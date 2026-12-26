import "server-only";

import { BULK_COLUMNS, parseCsv } from "@/lib/oms/csv";
import type { Product } from "@/lib/oms/types";
import { normalizePhone } from "@/lib/phone";

import type { NewOrder } from "./orders";

const MAX_ORDERS = 100;

/**
 * Turns CSV text into orders. Rows with the same phone and address become one order with several items.
 * Every problem is collected so nothing is created from a file that has mistakes.
 */
export function readBulkOrders(text: string, products: Product[]) {
  const [header = [], ...rows] = parseCsv(text);
  const columns = header.map((name) => name.toLowerCase().replace(/\s+/g, "_"));
  const missing = BULK_COLUMNS.slice(0, 6).filter((name) => !columns.includes(name));
  if (missing.length) return { orders: [], errors: [`Missing column(s): ${missing.join(", ")}`] };

  const bySku = new Map(products.map((product) => [product.sku.toLowerCase(), product]));
  const orders = new Map<string, NewOrder>();
  const errors: string[] = [];

  rows.forEach((cells, index) => {
    const line = index + 2;
    const get = (name: string) => cells[columns.indexOf(name)] ?? "";
    const phone = normalizePhone(get("phone"));
    const product = bySku.get(get("sku").toLowerCase());
    const qty = Number(get("qty"));
    const fee = Number(get("delivery_fee") || 0);
    const problems = [
      get("name").length < 2 && "name is missing",
      !phone && "phone is not valid",
      get("city").length < 2 && "city is missing",
      get("address").length < 5 && "address is too short",
      !product && `SKU "${get("sku")}" not found`,
      !(Number.isInteger(qty) && qty > 0 && qty <= 1000) && "qty must be a whole number",
      !(fee >= 0 && fee <= 100_000) && "delivery_fee is not valid",
    ].filter(Boolean);
    if (problems.length || !phone || !product) {
      errors.push(`Row ${line}: ${problems.join(", ")}`);
      return;
    }
    const key = `${phone}|${get("address").toLowerCase()}`;
    const order = orders.get(key) ?? {
      customerName: get("name").slice(0, 100),
      phone,
      city: get("city").slice(0, 60),
      address: get("address").slice(0, 300),
      deliveryFee: fee,
      instructions: get("instructions").slice(0, 500),
      items: [],
    };
    order.items.push({ productId: product.id, sku: product.sku, name: product.name, qty, price: product.price });
    orders.set(key, order);
  });

  if (!rows.length) errors.push("The file has no order rows.");
  if (orders.size > MAX_ORDERS) errors.push(`Upload at most ${MAX_ORDERS} orders at a time.`);
  return { orders: [...orders.values()], errors };
}
