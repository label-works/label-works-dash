import "server-only";

import type { Credentials, StoreData } from "./integrations";
import { safeFetchJson } from "./safe-fetch";

interface WooProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  price: string;
  type: string;
  description: string;
  stock_quantity: number | null;
  images?: { src: string; alt: string }[];
  image?: { src: string; alt: string };
  attributes?: { option?: string }[];
}

interface WooOrder {
  id: number;
  date_created_gmt: string;
  shipping_total: string;
  customer_note: string;
  billing: Record<string, string>;
  shipping: Record<string, string>;
  line_items: {
    product_id: number;
    variation_id: number;
    sku: string;
    name: string;
    quantity: number;
    price: number;
  }[];
}

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);

export async function fetchWooCommerce({ url, key, secret }: Credentials, testOnly: boolean): Promise<StoreData> {
  const base = url.replace(/\/+$/, "");
  const get = <T>(path: string) =>
    safeFetchJson<T>(new URL(`${base}/wp-json/wc/v3/${path}`), {
      headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
    });

  if (testOnly) {
    await get("products?per_page=1");
    return { products: [], orders: [] };
  }

  const products: StoreData["products"] = [];
  const add = (item: WooProduct, parent?: WooProduct) => {
    const name = parent ? `${parent.name} - ${item.attributes?.map((a) => a.option).join(" / ")}` : item.name;
    const image = item.image ?? item.images?.[0] ?? parent?.images?.[0];
    const slug = parent?.slug ?? item.slug;
    products.push({
      id: `woo-${item.id}`,
      stock: Math.max(0, item.stock_quantity ?? 0),
      data: {
        name,
        sku: item.sku || `WOO-${item.id}`,
        price: Number(item.price) || 0,
        cost: 0,
        reorderAt: 5,
        imageUrl: image?.src ?? "",
        imageAlt: image?.alt || name,
        description: text(parent?.description || item.description || ""),
        slug,
        seoTitle: name.slice(0, 70),
        seoDescription: text(parent?.description || item.description || "").slice(0, 160),
      },
    });
  };

  for (let page = 1; page <= 3; page++) {
    const batch = await get<WooProduct[]>(`products?per_page=50&page=${page}`);
    for (const product of batch) {
      if (product.type === "variable") {
        const variations = await get<WooProduct[]>(`products/${product.id}/variations?per_page=50`);
        for (const variation of variations) add(variation, product);
      } else add(product);
    }
    if (batch.length < 50) break;
  }

  const orders = await get<WooOrder[]>("orders?per_page=50&status=processing,pending,on-hold");
  return {
    products,
    orders: orders.map((order) => {
      const to = order.shipping.address_1 ? order.shipping : order.billing;
      return {
        id: `woo-${order.id}`,
        at: Date.parse(`${order.date_created_gmt}Z`),
        data: {
          customerName: `${to.first_name ?? ""} ${to.last_name ?? ""}`.trim() || "Unknown",
          phone: order.billing.phone ?? "",
          address: `${to.address_1 ?? ""} ${to.address_2 ?? ""}`.trim(),
          city: to.city ?? "",
          instructions: (order.customer_note ?? "").slice(0, 500),
          deliveryFee: Number(order.shipping_total) || 0,
          items: order.line_items.map((item) => ({
            productId: `woo-${item.variation_id || item.product_id}`,
            sku: item.sku ?? "",
            name: item.name,
            qty: item.quantity,
            price: Number(item.price) || 0,
          })),
        },
      };
    }),
  };
}
