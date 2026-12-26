import "server-only";

import {
  DEFAULT_BLOCKS,
  EMPTY_SITE,
  type SiteBlock,
  type SiteFaq,
  type SiteMenuLink,
  type SitePage,
  type SiteSettings,
} from "@/lib/site";
import { adminDb } from "@/server/firebase-admin";
import { col } from "@/server/oms/db";
import { createOrder, getOrder, listOrders } from "@/server/oms/orders";
import { listProducts } from "@/server/oms/products";

import { randomBytes } from "node:crypto";

/** siteId -> owner, so the website never needs to know a user id or hold any Firebase key. */
const sites = () => adminDb().collection("sites");
const settingsRef = (uid: string) => col(uid, "meta").doc("site");

export async function getSiteSettings(uid: string) {
  const doc = await settingsRef(uid).get();
  return { siteId: (doc.get("siteId") as string) ?? "", settings: { ...EMPTY_SITE, ...doc.data() } as SiteSettings };
}

export async function saveSiteSettings(uid: string, settings: SiteSettings) {
  const current = (await settingsRef(uid).get()).get("siteId") as string | undefined;
  const siteId = current ?? randomBytes(12).toString("hex");
  await sites().doc(siteId).set({ uid });
  await settingsRef(uid).set({ ...settings, siteId });
}

type Lists = { pages: SitePage; faqs: SiteFaq; blocks: SiteBlock; menus: SiteMenuLink };
const listRef = (uid: string, name: keyof Lists) => col(uid, "meta").doc(`site-${name}`);

/** undefined until the list has been saved once. */
export async function getSiteList<K extends keyof Lists>(uid: string, name: K) {
  return (await listRef(uid, name).get()).get("items") as Lists[K][] | undefined;
}

export async function saveSiteList<K extends keyof Lists>(uid: string, name: K, items: Lists[K][]) {
  await listRef(uid, name).set({ items });
}

/** A GitHub "blob" page is not an image; the raw address is. */
const imageSource = (url: string) =>
  url.replace(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\//, "https://raw.githubusercontent.com/$1/$2/");

/** Includes the internal id and free stock, which must not leave the server. */
async function publishedProducts(uid: string) {
  const slugs = new Set<string>();
  return (await listProducts(uid))
    .filter((product) => product.published)
    .map((product) => {
      let slug = product.slug || product.id;
      if (slugs.has(slug)) slug = `${slug}-${product.id.slice(0, 6).toLowerCase()}`;
      slugs.add(slug);
      return {
        id: product.id,
        available: product.onHand - product.reserved,
        slug,
        name: product.name,
        sku: product.sku,
        price: product.price,
        imageUrl: imageSource(product.imageUrl),
        imageAlt: product.imageAlt,
        category: product.category ?? "",
        brand: product.brand ?? "",
        description: product.description,
        sections: product.sections ?? [],
        faqs: product.faqs ?? [],
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
      };
    });
}

/** The store owner, only while the website is published. */
async function publishedSite(siteId: string) {
  if (!/^[a-f0-9]{24}$/.test(siteId)) return null;
  const link = await sites().doc(siteId).get();
  if (!link.exists) return null;
  const uid = link.get("uid") as string;
  const { settings } = await getSiteSettings(uid);
  return settings.enabled ? { uid, settings } : null;
}

/** Only what a shopper may see: no cost, no stock counts, nothing about orders or customers. */
export async function getPublicStore(siteId: string) {
  const found = await publishedSite(siteId);
  if (!found) return null;
  const { uid, settings } = found;

  const products = (await publishedProducts(uid)).map(({ id: _, available, ...product }) => ({
    ...product,
    inStock: available > 0,
  }));
  const [pages, faqs, blocks, menus] = await Promise.all([
    getSiteList(uid, "pages"),
    getSiteList(uid, "faqs"),
    getSiteList(uid, "blocks"),
    getSiteList(uid, "menus"),
  ]);
  return {
    site: { ...settings, siteId: undefined },
    menus: menus ?? [],
    products,
    pages: (pages ?? []).filter((page) => page.published),
    faqs: (faqs ?? []).filter((faq) => faq.showOn !== "hidden"),
    blocks: (blocks ?? DEFAULT_BLOCKS).filter((block) => block.enabled),
  };
}

export interface WebsiteOrder {
  customerName: string;
  phone: string;
  city: string;
  address: string;
  instructions: string;
  items: { slug: string; qty: number }[];
}

/** A cash on delivery order from the website. Prices and stock come from the server, never from the browser. */
export async function placeWebsiteOrder(siteId: string, input: WebsiteOrder) {
  const found = await publishedSite(siteId);
  if (!found) throw new Error("The store is not taking orders right now.");
  const { uid, settings } = found;

  // Limits against fake order floods; each order still needs confirmation in the OMS.
  const waiting = (await listOrders(uid)).filter((order) => order.source === "website" && order.status === "new");
  if (waiting.filter((order) => order.phone === input.phone).length >= 3) {
    throw new Error("You already have orders waiting for confirmation. Please contact support.");
  }
  if (waiting.filter((order) => order.createdAt > Date.now() - 3_600_000).length >= 60) {
    throw new Error("Too many orders right now. Please try again later.");
  }

  const products = await publishedProducts(uid);
  const wanted = new Map<string, number>();
  for (const item of input.items) wanted.set(item.slug, (wanted.get(item.slug) ?? 0) + item.qty);
  const items = [...wanted].map(([slug, qty]) => {
    const product = products.find((entry) => entry.slug === slug);
    if (!product) throw new Error("A product in your cart is no longer sold. Please remove it.");
    if (product.available < qty) throw new Error(`Only ${Math.max(0, product.available)} of ${product.name} left.`);
    return { productId: product.id, sku: product.sku, name: product.name, qty, price: product.price };
  });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const free = settings.freeDeliveryAbove > 0 && subtotal >= settings.freeDeliveryAbove;
  const deliveryFee = free ? 0 : settings.deliveryFee;
  const id = adminDb().collection("users").doc().id;
  const { customerName, phone, city, address, instructions } = input;
  await createOrder(uid, { customerName, phone, city, address, instructions, items, deliveryFee }, "website", id);
  const order = await getOrder(uid, id);
  return { number: order?.number ?? "", total: subtotal + deliveryFee };
}
