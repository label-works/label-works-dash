/** Catalogue of everything a store can connect. Safe to import on the client: no secrets here. */
export interface IntegrationField {
  name: string;
  label: string;
  secret?: boolean;
  placeholder?: string;
}

export type IntegrationCategory = "Store" | "Courier" | "Marketplace" | "Dropshipping" | "Custom" | "Design";

export interface Provider {
  id: string;
  name: string;
  category: IntegrationCategory;
  /** "ready" providers have an adapter that can test the connection. Others only keep the credentials for now. */
  ready: boolean;
  canSync?: boolean;
  help: string;
  fields: IntegrationField[];
}

const url = (label = "Store address", placeholder = "https://yourstore.com"): IntegrationField => ({
  name: "url",
  label,
  placeholder,
});
const secret = (name: string, label: string): IntegrationField => ({ name, label, secret: true });

const courier = (id: string, name: string): Provider => ({
  id,
  name,
  category: "Courier",
  ready: false,
  help: `API credentials from your ${name} account.`,
  fields: [secret("key", "API key"), secret("secret", "API password or secret")],
});

export const PROVIDERS: Provider[] = [
  {
    id: "shopify",
    name: "Shopify",
    category: "Store",
    ready: true,
    canSync: true,
    help: "Dev Dashboard app with read_products, read_inventory and read_orders, installed on your store.",
    fields: [
      url("Store address", "yourstore.myshopify.com"),
      secret("key", "Client ID"),
      secret("secret", "Client secret"),
    ],
  },
  {
    id: "woocommerce",
    name: "WooCommerce",
    category: "Store",
    ready: true,
    canSync: true,
    help: "WooCommerce > Settings > Advanced > REST API. A Read key is enough.",
    fields: [url(), secret("key", "Consumer key"), secret("secret", "Consumer secret")],
  },
  {
    id: "custom",
    name: "Custom ecommerce",
    category: "Custom",
    ready: true,
    help: "Your own platform. The test calls this URL with the token as a Bearer header and expects JSON.",
    fields: [url("API URL", "https://api.yourstore.com/health"), secret("secret", "API token")],
  },
  courier("leopards", "Leopards"),
  courier("trax", "Trax"),
  courier("oshi", "OSHI"),
  courier("tcs", "TCS"),
  courier("postex", "PostEx"),
  {
    id: "daraz",
    name: "Daraz",
    category: "Marketplace",
    ready: false,
    help: "App key and secret from Daraz Open Platform.",
    fields: [secret("key", "App key"), secret("secret", "App secret")],
  },
  {
    id: "dropshipping",
    name: "Dropshipping supplier",
    category: "Dropshipping",
    ready: false,
    help: "Your supplier's API address and key.",
    fields: [url("Supplier API URL", "https://supplier.com/api"), secret("secret", "API key")],
  },
  {
    id: "canva",
    name: "Canva",
    category: "Design",
    ready: false,
    help: "Client ID and secret of your Canva developer app.",
    fields: [secret("key", "Client ID"), secret("secret", "Client secret")],
  },
];

export const getProvider = (id: string) => PROVIDERS.find((provider) => provider.id === id);

export interface Connection {
  provider: string;
  url: string;
  connectedAt: number;
  lastTest: { ok: boolean; message: string; at: number } | null;
}
