"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import type { ActionResult } from "@/components/oms/forms";
import { normalizePhone } from "@/lib/phone";
import { ACCENTS, BLOCK_TYPES, type BlockType } from "@/lib/site";
import { getActiveUser } from "@/server/auth/session";
import { saveSiteList, saveSiteSettings } from "@/server/site";

const text = (max: number) => z.string().trim().max(max).default("");
const webUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ })]);
const checkbox = z.literal("yes").optional().transform(Boolean);
/** Pages that already exist on the website cannot be used as a custom page address. */
const RESERVED = ["cart", "products", "blog", "category", "faq", "sitemap", "robots", "llms"];

const settingsSchema = z.object({
  enabled: checkbox,
  storeName: z.string().trim().min(2).max(80),
  tagline: text(120),
  announcement: text(160),
  logoUrl: webUrl,
  whatsapp: text(20),
  whatsappButton: checkbox,
  email: z.union([z.literal(""), z.email()]),
  address: text(300),
  delivery: text(1500),
  seoTitle: text(70),
  seoDescription: text(160),
  allowAiCrawlers: checkbox,
  accent: z.enum(ACCENTS),
  cartButtonText: text(40),
  deliveryFee: z.coerce.number().int().min(0).max(100000).catch(0),
  freeDeliveryAbove: z.coerce.number().int().min(0).max(10000000).catch(0),
  productsTitle: text(100),
  productsIntro: text(600),
  footerText: text(400),
  facebookUrl: webUrl,
  instagramUrl: webUrl,
  tiktokUrl: webUrl,
});

/** A path on the website itself, or a full https address. */
const href = z.union([z.literal(""), z.string().regex(/^\/(?![/\\])/), z.url({ protocol: /^https$/ })]);

const menuSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: href.refine(Boolean, "Enter a link"),
  place: z.enum(["header", "footer"]),
});

const pageSchema = z.object({
  kind: z.enum(["page", "post"]),
  imageUrl: webUrl,
  date: z.union([z.literal(""), z.iso.date()]),
  title: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and dashes")
    .refine((slug) => !RESERVED.includes(slug), "This address is already used by the website"),
  body: text(8000),
  seoTitle: text(70),
  seoDescription: text(160),
  published: z.boolean(),
});

const faqSchema = z.object({
  question: z.string().trim().min(3).max(200),
  answer: z.string().trim().min(3).max(3000),
  showOn: z.enum(["home", "product", "faq", "hidden"]),
});

const blockSchema = z.object({
  type: z.enum(Object.keys(BLOCK_TYPES) as [BlockType, ...BlockType[]]),
  placement: z.string().max(80),
  title: text(120),
  text: text(3000),
  imageUrl: webUrl,
  buttonLabel: text(40),
  buttonUrl: href,
  category: text(60),
  component: z
    .string()
    .regex(/^([A-Z][A-Za-z0-9]{0,59})?$/, "Use the component name, e.g. SizeChart")
    .default(""),
  limit: z.coerce.number().int().min(1).max(48).catch(8),
  enabled: z.boolean(),
});

function problem(error: z.ZodError) {
  const [first] = error.issues;
  const path = first.path.map((part) => (typeof part === "number" ? `#${part + 1}` : String(part)));
  return { error: `${path.join(" ")}: ${first.message}` };
}

export async function saveWebsite(_: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  const input = settingsSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return problem(input.error);
  await saveSiteSettings(user.uid, { ...input.data, whatsapp: normalizePhone(input.data.whatsapp) ?? "" });
  revalidatePath("/dashboard/website");
  return { ok: "Website settings saved." };
}

async function saveList<T>(name: "pages" | "faqs" | "blocks" | "menus", schema: z.ZodType<T>, form: FormData) {
  const user = await getActiveUser();
  if (!user) return { error: "Please sign in again." };
  let items: unknown;
  try {
    items = JSON.parse(String(form.get("items")));
  } catch {
    return { error: "Could not read the form." };
  }
  const input = z.array(schema).max(60).safeParse(items);
  if (!input.success) return problem(input.error);
  if (name === "pages") {
    const slugs = (input.data as { slug: string }[]).map((page) => page.slug);
    if (new Set(slugs).size !== slugs.length) return { error: "Two pages have the same address." };
  }
  await saveSiteList(user.uid, name, input.data as never);
  revalidatePath(`/dashboard/website/${name === "blocks" ? "components" : name}`);
  return { ok: "Saved. The website updates within a minute." };
}

export async function savePages(_: ActionResult, form: FormData): Promise<ActionResult> {
  return saveList("pages", pageSchema, form);
}

export async function saveFaqs(_: ActionResult, form: FormData): Promise<ActionResult> {
  return saveList("faqs", faqSchema, form);
}

export async function saveMenus(_: ActionResult, form: FormData): Promise<ActionResult> {
  return saveList("menus", menuSchema, form);
}

export async function saveBlocks(_: ActionResult, form: FormData): Promise<ActionResult> {
  return saveList("blocks", blockSchema, form);
}
