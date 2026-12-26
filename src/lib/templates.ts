export type TemplateCategory = "Airway Bill" | "Sticker" | "Thank You Card";

export interface TemplateItem {
  type: "text" | "box";
  left: number;
  top: number;
  width: number;
  height?: number;
  text?: string;
  size?: number;
  bold?: boolean;
  center?: boolean;
}

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  /** Canvas size in CSS pixels (96 per inch). */
  width: number;
  height: number;
  items?: TemplateItem[];
  /** Fabric JSON, present once a user has saved a design. */
  data?: object;
}

export const BUILT_IN_TEMPLATES: Template[] = [
  {
    id: "airway-4x6",
    name: "Airway Bill 4 x 6 in",
    category: "Airway Bill",
    width: 384,
    height: 576,
    items: [
      { type: "box", left: 8, top: 8, width: 366, height: 558 },
      { type: "text", left: 20, top: 20, width: 344, text: "{{store_name}}", size: 22, bold: true },
      {
        type: "text",
        left: 20,
        top: 70,
        width: 344,
        text: "TO: {{customer_name}}\n{{customer_phone}}\n{{address}}\n{{city}}",
      },
      { type: "box", left: 20, top: 200, width: 344, height: 80 },
      {
        type: "text",
        left: 20,
        top: 214,
        width: 344,
        text: "COD AMOUNT\nRs {{amount}}",
        size: 22,
        bold: true,
        center: true,
      },
      { type: "text", left: 20, top: 300, width: 344, text: "Order: {{order_no}}\nItems: {{items}}\nRider: {{rider}}" },
      { type: "box", left: 20, top: 420, width: 344, height: 90 },
      { type: "text", left: 20, top: 455, width: 344, text: "BARCODE {{tracking_no}}", center: true },
      { type: "text", left: 20, top: 530, width: 344, text: "From: {{store_address}}", size: 11 },
    ],
  },
  {
    id: "sticker-3x3",
    name: "Sticker 3 x 3 in",
    category: "Sticker",
    width: 288,
    height: 288,
    items: [
      { type: "box", left: 10, top: 10, width: 266, height: 266 },
      { type: "text", left: 20, top: 90, width: 248, text: "{{store_name}}", size: 28, bold: true, center: true },
      { type: "text", left: 20, top: 150, width: 248, text: "Packed with care", size: 16, center: true },
    ],
  },
  {
    id: "thank-you-a6",
    name: "Thank You Card A6",
    category: "Thank You Card",
    width: 397,
    height: 559,
    items: [
      { type: "text", left: 30, top: 140, width: 337, text: "Thank You!", size: 46, bold: true, center: true },
      {
        type: "text",
        left: 40,
        top: 240,
        width: 317,
        text: "Dear {{customer_name}},\nThank you for shopping with {{store_name}}. We hope you love your order.",
        size: 16,
        center: true,
      },
      { type: "text", left: 40, top: 480, width: 317, text: "Follow us: {{instagram}}", size: 13, center: true },
    ],
  },
];

const KEY = "label-works:templates";

/** Saved designs live in this browser until database storage is added. */
export function loadSavedTemplates(): Template[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function storeSavedTemplates(templates: Template[]) {
  localStorage.setItem(KEY, JSON.stringify(templates));
}
