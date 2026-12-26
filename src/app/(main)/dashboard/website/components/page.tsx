import type { Metadata } from "next";

import { ListEditor } from "@/components/oms/list-editor";
import { PageHeader } from "@/components/oms/ui";
import { BLOCK_TYPES, DEFAULT_BLOCKS, EMPTY_BLOCK } from "@/lib/site";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";
import { getSiteList } from "@/server/site";

import { saveBlocks } from "../actions";

export const metadata: Metadata = { title: "Website components · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [blocks, pages, products] = await Promise.all([
    getSiteList(uid, "blocks"),
    getSiteList(uid, "pages"),
    listProducts(uid),
  ]);
  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))] as string[];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Components" description="Choose what appears on each page, in the order listed here." />
      <ListEditor
        action={saveBlocks}
        initial={blocks ?? DEFAULT_BLOCKS}
        titleField="type"
        addLabel="Add component"
        blank={EMPTY_BLOCK}
        fields={[
          {
            name: "type",
            label: "Component",
            type: "select",
            options: Object.entries(BLOCK_TYPES).map(([value, label]) => ({ value, label })),
          },
          {
            name: "placement",
            label: "Show on",
            type: "select",
            options: [
              { value: "home", label: "Home page" },
              { value: "products", label: "All products page" },
              { value: "product", label: "Every product page (below the product)" },
              ...categories.map((name) => ({ value: `category:${name}`, label: `Category: ${name}` })),
              ...(pages ?? []).map((page) => ({ value: `page:${page.slug}`, label: `Page: ${page.title}` })),
            ],
          },
          { name: "enabled", label: "Visible", type: "checkbox" },
          { name: "component", label: "Component name (custom component only), e.g. SizeChart" },
          { name: "title", label: "Heading" },
          { name: "text", label: "Text (hero, text and banner)", type: "textarea" },
          { name: "imageUrl", label: "Image URL, https (hero and banner)", type: "url" },
          { name: "buttonLabel", label: "Button text" },
          { name: "buttonUrl", label: "Button link, e.g. /products" },
          { name: "category", label: "Only this category (product grid, optional)" },
          { name: "limit", label: "How many products (product grid)", type: "number" },
        ]}
      />
    </div>
  );
}
