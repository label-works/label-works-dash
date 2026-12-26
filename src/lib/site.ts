/** Content the public website shows. Shared shape between the dashboard and the store API. */
export interface Faq {
  question: string;
  answer: string;
}

export interface ContentSection {
  heading: string;
  body: string;
}

export const ACCENTS = ["slate", "emerald", "blue", "violet", "rose", "amber"] as const;
export type Accent = (typeof ACCENTS)[number];

export interface SiteMenuLink {
  label: string;
  url: string;
  place: "header" | "footer";
}

export interface SiteSettings {
  enabled: boolean;
  storeName: string;
  tagline: string;
  announcement: string;
  logoUrl: string;
  whatsapp: string;
  whatsappButton: boolean;
  email: string;
  address: string;
  delivery: string;
  seoTitle: string;
  seoDescription: string;
  allowAiCrawlers: boolean;
  accent: Accent;
  cartButtonText: string;
  deliveryFee: number;
  /** Delivery is free from this order value; 0 turns it off. */
  freeDeliveryAbove: number;
  productsTitle: string;
  productsIntro: string;
  footerText: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
}

export interface SitePage {
  kind: "page" | "post";
  title: string;
  slug: string;
  body: string;
  imageUrl: string;
  date: string;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
}

export interface SiteFaq extends Faq {
  showOn: "home" | "product" | "faq" | "hidden";
}

export const BLOCK_TYPES = {
  hero: "Hero banner",
  products: "Product grid",
  categories: "Category list",
  faq: "FAQs",
  text: "Text",
  banner: "Image banner",
  delivery: "Delivery and returns",
  custom: "Custom component (from code)",
} as const;

export type BlockType = keyof typeof BLOCK_TYPES;

export interface SiteBlock {
  type: BlockType;
  /** "home", "products", "product", "category:<name>" or "page:<slug>" */
  placement: string;
  title: string;
  text: string;
  imageUrl: string;
  buttonLabel: string;
  buttonUrl: string;
  category: string;
  limit: number;
  /** Name registered in the website's src/components/custom. */
  component: string;
  enabled: boolean;
}

export const EMPTY_BLOCK: SiteBlock = {
  type: "text",
  placement: "home",
  title: "",
  text: "",
  imageUrl: "",
  buttonLabel: "",
  buttonUrl: "",
  category: "",
  limit: 8,
  component: "",
  enabled: true,
};

/** Used until the store saves its own components. */
export const DEFAULT_BLOCKS: SiteBlock[] = [
  { ...EMPTY_BLOCK, type: "hero", buttonLabel: "Shop now", buttonUrl: "/products" },
  { ...EMPTY_BLOCK, type: "products", title: "Our products" },
  { ...EMPTY_BLOCK, type: "faq", title: "Common questions" },
];

export const EMPTY_SITE: SiteSettings = {
  enabled: false,
  storeName: "",
  tagline: "",
  announcement: "",
  logoUrl: "",
  whatsapp: "",
  whatsappButton: true,
  email: "",
  address: "",
  delivery: "",
  seoTitle: "",
  seoDescription: "",
  allowAiCrawlers: true,
  accent: "slate",
  cartButtonText: "Add to cart",
  deliveryFee: 0,
  freeDeliveryAbove: 0,
  productsTitle: "All products",
  productsIntro: "",
  footerText: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
};
