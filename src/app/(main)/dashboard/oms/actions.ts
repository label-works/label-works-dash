"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import type { ActionResult } from "@/components/oms/forms";
import { getProvider } from "@/lib/integrations";
import { RETURN_REASONS } from "@/lib/oms/types";
import { normalizePhone } from "@/lib/phone";
import { getActiveUser } from "@/server/auth/session";
import * as batches from "@/server/oms/batches";
import { readBulkOrders } from "@/server/oms/bulk";
import * as cod from "@/server/oms/cod";
import * as fulfillment from "@/server/oms/fulfillment";
import * as integrations from "@/server/oms/integrations";
import * as orders from "@/server/oms/orders";
import * as picklists from "@/server/oms/picklists";
import * as pos from "@/server/oms/pos";
import * as products from "@/server/oms/products";
import { addRider, setRiderActive } from "@/server/oms/riders";
import * as taxonomy from "@/server/oms/taxonomy";

async function run(work: (uid: string) => Promise<string | undefined>): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  try {
    const ok = await work(user.uid);
    revalidatePath("/dashboard", "layout");
    return { ok };
  } catch (error) {
    console.error(error);
    if (error instanceof z.ZodError) return { error: `${error.issues[0].path.join(".")}: ${error.issues[0].message}` };
    return { error: error instanceof Error ? error.message : "Something went wrong." };
  }
}

const id = z.string().regex(/^[\w-]+$/);
const amount = z.coerce.number().min(0).max(10_000_000);
const whole = z.coerce.number().int().min(0).max(1_000_000);
const phone = z.string().transform((value, ctx) => {
  const result = normalizePhone(value);
  if (!result) ctx.addIssue({ code: "custom", message: "Enter a valid number, e.g. 03001234567." });
  return result ?? "";
});

/** Repeater fields arrive as JSON. Empty blocks are dropped. */
function blocks<A extends string, B extends string>(title: A, text: B) {
  return z
    .string()
    .default("[]")
    .transform((value) => JSON.parse(value) as unknown)
    .pipe(z.array(z.object({ [title]: z.string().trim().max(200), [text]: z.string().trim().max(3000) })).max(20))
    .transform((rows) => rows.filter((row) => row[title] && row[text]) as unknown as Record<A | B, string>[]);
}

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  sku: z.string().trim().min(1).max(60),
  price: amount,
  cost: amount,
  reorderAt: whole,
  imageUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Use an https image link." })]),
  imageAlt: z.string().trim().max(160),
  description: z.string().trim().max(2000),
  slug: z.string().trim().max(120),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(160),
  category: z.string().trim().max(60).default(""),
  brand: z.string().trim().max(60).default(""),
  published: z.literal("yes").optional().transform(Boolean),
  sections: blocks("heading", "body"),
  faqs: blocks("question", "answer"),
});

function parseProduct(form: FormData) {
  const input = productSchema.parse(Object.fromEntries(form));
  const slug = (input.slug || input.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return {
    ...input,
    slug,
    imageAlt: input.imageAlt || input.name,
    seoTitle: input.seoTitle || input.name.slice(0, 70),
  };
}

export async function createProduct(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    await products.createProduct(uid, parseProduct(form), whole.parse(form.get("onHand")));
    return "Product added.";
  });
}

export async function updateProduct(productId: string, _: ActionResult, form: FormData) {
  return run(async (uid) => {
    await products.updateProduct(uid, id.parse(productId), parseProduct(form));
    return "Product saved.";
  });
}

export async function deleteProduct(productId: string) {
  return run(async (uid) => {
    await products.deleteProduct(uid, id.parse(productId));
    return "Product deleted.";
  });
}

export async function adjustStock(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const input = z
      .object({
        productId: id,
        delta: z.coerce.number().int().min(-100_000).max(100_000),
        reason: z.string().trim().min(2).max(100),
      })
      .parse(Object.fromEntries(form));
    await products.adjustStock(uid, input.productId, input.delta, input.reason);
    return "Stock updated.";
  });
}

export async function createOrder(_: ActionResult, form: FormData) {
  const result = await run(async (uid) => {
    const input = z
      .object({
        customerName: z.string().trim().min(2).max(100),
        phone,
        address: z.string().trim().min(5).max(300),
        city: z.string().trim().min(2).max(60),
        deliveryFee: amount,
        instructions: z.string().trim().max(500).default(""),
      })
      .parse(Object.fromEntries(form));
    const catalogue = await products.listProducts(uid);
    const quantities = form.getAll("qty");
    const items = form.getAll("productId").flatMap((value, index) => {
      const product = catalogue.find((item) => item.id === value);
      if (!product) return [];
      const qty = z.coerce.number().int().min(1).max(1000).parse(quantities[index]);
      return [{ productId: product.id, sku: product.sku, name: product.name, qty, price: product.price }];
    });
    if (!items.length) throw new Error("Add at least one product.");
    await orders.createOrder(uid, { ...input, items });
    return undefined;
  });
  if (!result?.error) redirect("/dashboard/oms/orders");
  return result;
}

type OrderAction = "confirm" | "cancel" | "delivered" | "verified" | "damaged" | "missing" | "settled" | "refunded";

export async function orderAction(orderId: string, action: OrderAction) {
  return run(async (uid) => {
    const target = id.parse(orderId);
    const steps: Record<OrderAction, () => Promise<void>> = {
      confirm: () => orders.confirmOrder(uid, target),
      cancel: () => orders.cancelOrder(uid, target),
      delivered: () => orders.markDelivered(uid, target),
      verified: () => orders.receiveReturn(uid, target, "verified"),
      damaged: () => orders.receiveReturn(uid, target, "damaged"),
      missing: () => orders.receiveReturn(uid, target, "missing"),
      settled: () => orders.settleClaim(uid, target),
      refunded: () => orders.markRefunded(uid, target),
    };
    await steps[
      z.enum(["confirm", "cancel", "delivered", "verified", "damaged", "missing", "settled", "refunded"]).parse(action)
    ]();
    return "Order updated.";
  });
}

export async function bookShipment(orderId: string, _: ActionResult, form: FormData) {
  return run(async (uid) => {
    await orders.bookShipment(uid, id.parse(orderId), id.parse(form.get("riderId")));
    return "Shipment booked.";
  });
}

export async function startReturn(orderId: string, _: ActionResult, form: FormData) {
  return run(async (uid) => {
    await orders.startReturn(
      uid,
      id.parse(orderId),
      z.enum(RETURN_REASONS as [string, ...string[]]).parse(form.get("reason")),
    );
    return "Return started. Receive it from Returns when the parcel is back.";
  });
}

export async function settleCash(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const ids = z.array(id).min(1, "Select at least one order.").max(200).parse(form.getAll("orderId"));
    const received = z.coerce
      .number()
      .min(0)
      .max(100_000_000)
      .parse(form.get("received") || undefined);
    const note = z
      .string()
      .trim()
      .max(200)
      .parse(form.get("note") ?? "");
    const number = await cod.settle(uid, ids, received, note);
    return `${number} recorded.`;
  });
}

/** Handles one scanned or typed tracking number. */
export async function scanReturn(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const code = z
      .string()
      .trim()
      .min(3, "Scan a tracking or order number.")
      .max(40)
      .parse(form.get("code"))
      .toUpperCase();
    const outcome = z.enum(["verified", "damaged", "missing"]).parse(form.get("outcome"));
    const all = await orders.listOrders(uid);
    const order = all.find((item) => item.shipment?.tracking === code || item.number === code);
    if (!order) throw new Error(`Nothing found for ${code}.`);
    // A parcel can come back before anyone marked it as a return.
    if (order.status === "shipped") await orders.startReturn(uid, order.id, "Other");
    else if (order.status !== "returned") throw new Error(`${order.number} is not a return (${order.status}).`);
    await orders.receiveReturn(uid, order.id, outcome);
    return `${order.number} marked ${outcome}.`;
  });
}

export async function createBatch(courier: string) {
  return run(async (uid) => `${await batches.createBatch(uid, id.parse(courier))} created.`);
}

export async function createSale(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const input = z
      .object({
        customerName: z.string().trim().max(100),
        phone: z.string().trim().max(20),
        address: z.string().trim().max(300),
        city: z.string().trim().max(60),
        deliveryFee: amount,
        mode: z.enum(["now", "later"]),
      })
      .parse(Object.fromEntries(form));
    const { mode, ...sale } = input;
    if (mode === "later" && (sale.customerName.length < 2 || sale.address.length < 5 || !normalizePhone(sale.phone))) {
      throw new Error("Add the customer name, phone and address for delivery.");
    }
    const catalogue = await products.listProducts(uid);
    const quantities = form.getAll("qty");
    const items = form.getAll("productId").flatMap((value, index) => {
      const product = catalogue.find((item) => item.id === value);
      if (!product) return [];
      const qty = z.coerce.number().int().min(1).max(1000).parse(quantities[index]);
      return [{ productId: product.id, sku: product.sku, name: product.name, qty, price: product.price }];
    });
    if (!items.length) throw new Error("Add at least one product.");
    const number = await pos.createSale(
      uid,
      {
        ...sale,
        customerName: sale.customerName || "Walk-in customer",
        phone: normalizePhone(sale.phone) ?? "",
        items,
      },
      mode === "now",
    );
    return `Sale ${number} saved.`;
  });
}

export async function completeSale(orderId: string) {
  return run(async (uid) => {
    await pos.completeSale(uid, id.parse(orderId));
    return "Delivered and paid.";
  });
}

const kind = z.enum(["categories", "brands"]);

export async function addTaxonomy(type: taxonomy.TaxonomyKind, _: ActionResult, form: FormData) {
  return run(async (uid) => {
    await taxonomy.addName(uid, kind.parse(type), z.string().trim().min(2).max(60).parse(form.get("name")));
    return "Added.";
  });
}

export async function removeTaxonomy(type: taxonomy.TaxonomyKind, itemId: string) {
  return run(async (uid) => {
    await taxonomy.removeName(uid, kind.parse(type), z.string().min(1).max(200).parse(itemId));
    return "Removed.";
  });
}

export async function bulkOrderAction(orderIds: string[], action: "confirm" | "cancel") {
  return run(async (uid) => {
    const ids = z.array(id).min(1, "Select at least one order.").max(200).parse(orderIds);
    const step = z.enum(["confirm", "cancel"]).parse(action) === "confirm" ? orders.confirmOrder : orders.cancelOrder;
    let done = 0;
    let failure = "";
    // One at a time, so two orders cannot both take the last piece of stock.
    for (const orderId of ids) {
      try {
        await step(uid, orderId);
        done++;
      } catch (error) {
        failure = error instanceof Error ? error.message : "Failed.";
      }
    }
    if (!done) throw new Error(failure);
    return `${done} order(s) updated${done < ids.length ? `, ${ids.length - done} skipped (${failure})` : ""}.`;
  });
}

export async function importOrders(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const text = z.string().min(10, "Choose a file or paste the rows.").max(200_000).parse(form.get("csv"));
    const { orders: parsed, errors } = readBulkOrders(text, await products.listProducts(uid));
    if (errors.length)
      throw new Error(`${errors.slice(0, 5).join(" | ")}${errors.length > 5 ? ` (+${errors.length - 5} more)` : ""}`);
    for (const order of parsed) await orders.createOrder(uid, order);
    return `${parsed.length} order(s) created.`;
  });
}

export async function createRider(_: ActionResult, form: FormData) {
  return run(async (uid) => {
    const input = z.object({ name: z.string().trim().min(2).max(60), phone }).parse(Object.fromEntries(form));
    await addRider(uid, input.name, input.phone);
    return "Rider added.";
  });
}

export async function toggleRider(riderId: string, active: boolean) {
  return run(async (uid) => {
    await setRiderActive(uid, id.parse(riderId), z.boolean().parse(active));
    return undefined;
  });
}

export async function connectIntegration(providerId: string, _: ActionResult, form: FormData) {
  return run(async (uid) => {
    const provider = getProvider(providerId);
    if (!provider) throw new Error("Unknown integration.");
    const values: Record<string, string> = {};
    for (const field of provider.fields) {
      let value = z.string().trim().min(3, `Enter ${field.label}.`).max(500).parse(form.get(field.name));
      if (field.name === "url" && !/^https?:\/\//.test(value)) value = `https://${value}`;
      values[field.name] = value;
    }
    await integrations.saveConnection(uid, provider, values);
    return `${provider.name} added. Open it to test the connection.`;
  });
}

export async function testIntegration(providerId: string) {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  try {
    const result = await integrations.testConnection(user.uid, id.parse(providerId));
    revalidatePath("/dashboard", "layout");
    return result.ok ? { ok: result.message } : { error: result.message };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Connection failed." };
  }
}

export async function sync(providerId: string) {
  return run((uid) => integrations.syncStore(uid, z.enum(["shopify", "woocommerce"]).parse(providerId)));
}

export async function disconnectIntegration(providerId: string) {
  return run(async (uid) => {
    await integrations.disconnect(uid, id.parse(providerId));
    return "Integration removed.";
  });
}

export async function createPicklist(orderIds: string[]) {
  const user = await getActiveUser();
  return run(async (uid) => {
    const ids = z.array(id).min(1, "Select at least one order.").max(100).parse(orderIds);
    const number = await picklists.createPicklist(uid, user?.name ?? "Store", ids);
    return `${number} created.`;
  });
}

export async function picklistAction(picklistId: string, action: "packed" | "delete" | "enable" | "disable") {
  return run(async (uid) => {
    const target = id.parse(picklistId);
    if (action === "packed") await picklists.markPicklistPacked(uid, target);
    else if (action === "delete") await picklists.deletePicklist(uid, target);
    else await picklists.setLinkEnabled(uid, target, action === "enable");
    return "Picklist updated.";
  });
}

export async function dispatchOrders(orderIds: string[], riderId: string) {
  return run(async (uid) => {
    const ids = z.array(id).min(1, "Select at least one order.").max(100).parse(orderIds);
    return fulfillment.dispatch(uid, ids, id.parse(riderId));
  });
}
