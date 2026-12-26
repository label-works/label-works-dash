import type { ContentSection, Faq } from "@/lib/site";

export type Source = "manual" | "pos" | "shopify" | "woocommerce" | "website";
export type ReturnOutcome = "verified" | "damaged" | "missing";
export type OrderStatus = "new" | "confirmed" | "shipped" | "delivered" | "returned" | "cancelled";

export interface ProductInput {
  name: string;
  sku: string;
  price: number;
  cost: number;
  reorderAt: number;
  imageUrl: string;
  imageAlt: string;
  description: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  category?: string;
  brand?: string;
  published?: boolean;
  sections?: ContentSection[];
  faqs?: Faq[];
}

export interface Product extends ProductInput {
  id: string;
  onHand: number;
  reserved: number;
  source: Source;
}

export interface Movement {
  id: string;
  sku: string;
  name: string;
  delta: number;
  reason: string;
  at: number;
}

export interface OrderItem {
  /** Empty when the item does not match a product, so no stock is tracked for it. */
  productId: string;
  sku: string;
  name: string;
  qty: number;
  price: number;
}

export interface Shipment {
  courier: string;
  riderId: string;
  riderName: string;
  tracking: string;
  bookedAt: number;
}

export interface Order {
  id: string;
  number: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  items: OrderItem[];
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  source: Source;
  createdAt: number;
  shipment: Shipment | null;
  cashReceived: boolean;
  packedAt?: number;
  instructions?: string;
  picklistId?: string;
  loadSheetId?: string;
  returnInfo?: ReturnInfo;
}

export const RETURN_REASONS = [
  "Customer refused",
  "Customer not reachable",
  "Wrong or incomplete address",
  "Damaged or wrong item",
  "Other",
];

export interface ReturnInfo {
  reason: string;
  startedAt: number;
  /** Null while the parcel is still on its way back. */
  receivedAt: number | null;
  damaged: boolean;
  outcome?: ReturnOutcome;
  /** Open until the courier or rider has made good a damaged or missing parcel. */
  claim?: "open" | "settled";
  batchId?: string;
  /** Set when the cash was already collected, so it has to go back to the customer. */
  refundDue: boolean;
}

export interface Settlement {
  id: string;
  number: string;
  riderId: string;
  riderName: string;
  createdAt: number;
  orderNumbers: string[];
  expected: number;
  received: number;
  note: string;
}

export interface Rider {
  id: string;
  name: string;
  phone: string;
  active: boolean;
}

export interface SyncLog {
  id: string;
  source: Source;
  ok: boolean;
  message: string;
  at: number;
}

export interface Picklist {
  id: string;
  number: string;
  token: string;
  linkEnabled: boolean;
  storeName: string;
  createdAt: number;
  lastPrintedAt: number | null;
  printCount: number;
  packedAt: number | null;
  units: number;
  items: { sku: string; name: string; imageUrl: string; qty: number; orders: string[] }[];
  orders: {
    id: string;
    number: string;
    customerName: string;
    phone: string;
    city: string;
    instructions: string;
    amount: number;
    lines: string[];
  }[];
}

export interface ReturnBatch {
  id: string;
  number: string;
  courier: string;
  createdAt: number;
  orderIds: string[];
}

export interface LoadSheet {
  id: string;
  number: string;
  riderName: string;
  createdAt: number;
  total: number;
  rows: {
    orderNumber: string;
    tracking: string;
    customerName: string;
    phone: string;
    address: string;
    city: string;
    amount: number;
  }[];
}
