import "server-only";

import type { Credentials, StoreData } from "./integrations";
import { safeFetchJson } from "./safe-fetch";

const VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";

type Money = { shopMoney: { amount: string } };
type Page<T> = { nodes: T[]; pageInfo: { hasNextPage: boolean; endCursor: string } };

interface Variant {
  id: string;
  title: string;
  sku: string | null;
  price: string;
  inventoryQuantity: number | null;
}

interface ShopProduct {
  title: string;
  handle: string;
  description: string;
  featuredMedia: { preview: { image: { url: string; altText: string | null } | null } | null } | null;
  variants: { nodes: Variant[] };
}

interface ShopOrder {
  id: string;
  createdAt: string;
  phone: string | null;
  note: string | null;
  totalShippingPriceSet: Money;
  shippingAddress: Record<"name" | "phone" | "address1" | "address2" | "city", string | null> | null;
  lineItems: {
    nodes: {
      title: string;
      quantity: number;
      sku: string | null;
      variant: { id: string } | null;
      originalUnitPriceSet: Money;
    }[];
  };
}

const PRODUCTS = `query($after: String) { products(first: 25, after: $after) {
  pageInfo { hasNextPage endCursor }
  nodes { title handle description featuredMedia { preview { image { url altText } } }
    variants(first: 30) { nodes { id title sku price inventoryQuantity } } } } }`;

const ORDERS = `{ orders(first: 50, reverse: true, sortKey: CREATED_AT, query: "status:open fulfillment_status:unfulfilled") {
  nodes { id createdAt phone note totalShippingPriceSet { shopMoney { amount } }
    shippingAddress { name phone address1 address2 city }
    lineItems(first: 30) { nodes { title quantity sku variant { id } originalUnitPriceSet { shopMoney { amount } } } } } } }`;

const numericId = (gid: string) => gid.split("/").pop() ?? gid;

export async function fetchShopify({ url, key, secret }: Credentials, testOnly: boolean): Promise<StoreData> {
  const host = new URL(url).hostname;
  if (!host.endsWith(".myshopify.com")) throw new Error("Use your .myshopify.com store address.");

  // Older custom apps hand out a permanent token; Dev Dashboard apps exchange their ID and secret for one.
  let token = secret;
  if (!secret.startsWith("shpat_")) {
    const result = await safeFetchJson<{ access_token: string }>(new URL(`https://${host}/admin/oauth/access_token`), {
      method: "POST",
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: key, client_secret: secret }),
    });
    token = result.access_token;
  }

  const query = async <T>(document: string, variables: object = {}) => {
    const body = await safeFetchJson<{ data: T; errors?: { message: string }[] }>(
      new URL(`https://${host}/admin/api/${VERSION}/graphql.json`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
        body: JSON.stringify({ query: document, variables }),
      },
    );
    if (body.errors?.length) throw new Error(`Shopify: ${body.errors[0].message}`);
    return body.data;
  };

  if (testOnly) {
    await query("{ shop { name } }");
    return { products: [], orders: [] };
  }

  const products: StoreData["products"] = [];
  let after: string | null = null;
  for (let page = 0; page < 6; page++) {
    const data: { products: Page<ShopProduct> } = await query(PRODUCTS, { after });
    for (const product of data.products.nodes) {
      const image = product.featuredMedia?.preview?.image;
      for (const variant of product.variants.nodes) {
        const name = variant.title === "Default Title" ? product.title : `${product.title} - ${variant.title}`;
        products.push({
          id: `shopify-${numericId(variant.id)}`,
          stock: Math.max(0, variant.inventoryQuantity ?? 0),
          data: {
            name,
            sku: variant.sku || `SH-${numericId(variant.id)}`,
            price: Number(variant.price) || 0,
            cost: 0,
            reorderAt: 5,
            imageUrl: image?.url ?? "",
            imageAlt: image?.altText || name,
            description: product.description.slice(0, 2000),
            slug: product.handle,
            seoTitle: name.slice(0, 70),
            seoDescription: product.description.slice(0, 160),
          },
        });
      }
    }
    if (!data.products.pageInfo.hasNextPage) break;
    after = data.products.pageInfo.endCursor;
  }

  const { orders } = await query<{ orders: { nodes: ShopOrder[] } }>(ORDERS);
  return {
    products,
    orders: orders.nodes.map((order) => {
      const to = order.shippingAddress;
      return {
        id: `shopify-${numericId(order.id)}`,
        at: Date.parse(order.createdAt),
        data: {
          customerName: to?.name || "Unknown",
          phone: to?.phone || order.phone || "",
          address: `${to?.address1 ?? ""} ${to?.address2 ?? ""}`.trim(),
          city: to?.city ?? "",
          instructions: (order.note ?? "").slice(0, 500),
          deliveryFee: Number(order.totalShippingPriceSet.shopMoney.amount) || 0,
          items: order.lineItems.nodes.map((item) => ({
            productId: item.variant ? `shopify-${numericId(item.variant.id)}` : "",
            sku: item.sku ?? "",
            name: item.title,
            qty: item.quantity,
            price: Number(item.originalUnitPriceSet.shopMoney.amount) || 0,
          })),
        },
      };
    }),
  };
}
