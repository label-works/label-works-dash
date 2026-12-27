import {
  Banknote,
  Bike,
  Blocks,
  CircleHelp,
  Code,
  FileText,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  type LucideIcon,
  Megaphone,
  Menu,
  Package,
  Plug,
  RefreshCw,
  Settings,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  Undo2,
  Users,
} from "lucide-react";

export type NavBadge = "new" | "updated" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  adminOnly?: boolean;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 0,
    items: [{ id: "dashboard", title: "Dashboard", url: "/dashboard/default", icon: LayoutDashboard }],
  },
  {
    id: 1,
    label: "Design",
    items: [{ id: "templates", title: "Templates", url: "/dashboard/templates", icon: LayoutTemplate }],
  },
  {
    id: 2,
    label: "Marketing",
    items: [
      { id: "ads", title: "Meta Ads", url: "/dashboard/ads", icon: Megaphone },
      { id: "social", title: "Social Posting", url: "/dashboard/social", icon: Share2 },
    ],
  },
  {
    id: 3,
    label: "Customers",
    adminOnly: true,
    items: [
      {
        id: "customers",
        title: "Customers",
        icon: Users,
        subItems: [
          { id: "all-customers", title: "All Customers", url: "/dashboard/customers" },
          { id: "requests", title: "Signup Requests", url: "/dashboard/customers/requests" },
          { id: "customer-analytics", title: "Analytics", url: "/dashboard/customers/analytics" },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "OMS",
    items: [
      {
        id: "orders",
        title: "Orders",
        icon: ShoppingBag,
        subItems: [
          { id: "all-orders", title: "All Orders", url: "/dashboard/oms/orders" },
          { id: "new-order", title: "New Order", url: "/dashboard/oms/orders/new" },
          { id: "bulk-orders", title: "Bulk Orders", url: "/dashboard/oms/orders/bulk" },
        ],
      },
      { id: "pos", title: "POS", url: "/dashboard/oms/pos", icon: Store },
      {
        id: "shipments",
        title: "Shipments",
        icon: Truck,
        subItems: [
          { id: "all-shipments", title: "All Shipments", url: "/dashboard/oms/shipments" },
          { id: "in-transit", title: "In Transit", url: "/dashboard/oms/shipments/in-transit" },
          { id: "picklist", title: "Picklist", url: "/dashboard/oms/picklist" },
          { id: "dispatch", title: "Dispatch", url: "/dashboard/oms/dispatch" },
          { id: "load-sheets", title: "Load Sheets", url: "/dashboard/oms/load-sheets" },
          { id: "tracking", title: "Tracking", url: "/dashboard/oms/shipments/tracking" },
        ],
      },
      {
        id: "products",
        title: "Products",
        icon: Package,
        subItems: [
          { id: "all-products", title: "All Products", url: "/dashboard/oms/products" },
          { id: "categories", title: "Categories", url: "/dashboard/oms/categories" },
          { id: "brands", title: "Brands", url: "/dashboard/oms/brands" },
          { id: "inventory", title: "Inventory", url: "/dashboard/oms/inventory" },
        ],
      },
      {
        id: "returns",
        title: "Returns",
        icon: Undo2,
        subItems: [
          { id: "return-orders", title: "Return Orders", url: "/dashboard/oms/returns" },
          { id: "batches", title: "Batches", url: "/dashboard/oms/returns/batches" },
        ],
      },
      { id: "cod", title: "COD", url: "/dashboard/oms/cod", icon: Banknote },
    ],
  },
  {
    id: 100,
    label: "Website",
    items: [
      { id: "website-settings", title: "Settings & SEO", url: "/dashboard/website", icon: Globe },
      { id: "website-pages", title: "Pages", url: "/dashboard/website/pages", icon: FileText },
      { id: "website-menus", title: "Menus", url: "/dashboard/website/menus", icon: Menu },
      { id: "website-components", title: "Components", url: "/dashboard/website/components", icon: Blocks },
      { id: "website-faqs", title: "FAQs", url: "/dashboard/website/faqs", icon: CircleHelp },
      { id: "website-code", title: "Code Editor", url: "/dashboard/website/code", icon: Code },
    ],
  },
  {
    id: 5,
    label: "Operations",
    items: [
      { id: "couriers", title: "Couriers", url: "/dashboard/oms/couriers", icon: Bike },
      { id: "integrations", title: "Integrations", url: "/dashboard/oms/integrations", icon: Plug },
      { id: "abandoned", title: "Abandoned", url: "/dashboard/operations/abandoned", icon: ShoppingCart },
      { id: "syncs", title: "Syncs", url: "/dashboard/operations/syncs", icon: RefreshCw },
      { id: "settings", title: "Settings", url: "/dashboard/operations/settings", icon: Settings },
    ],
  },
];
