import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";
import { listNames } from "@/server/oms/taxonomy";

import { ProductSheet } from "./product-sheet";

export const metadata: Metadata = { title: "Products · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [products, categories, brands] = await Promise.all([
    listProducts(uid),
    listNames(uid, "categories"),
    listNames(uid, "brands"),
  ]);
  const choices = { categories: categories.map((item) => item.name), brands: brands.map((item) => item.name) };
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Products" description={`${products.length} products`}>
        <ProductSheet choices={choices} />
      </PageHeader>
      {products.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category / Brand</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Available</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <ProductSheet product={product} choices={choices}>
                      <button
                        type="button"
                        className="flex cursor-pointer items-center gap-3 text-left font-medium hover:underline"
                      >
                        {product.imageUrl ? (
                          // biome-ignore lint/performance/noImgElement: images come from any store or repo
                          <img
                            src={product.imageUrl}
                            alt={product.imageAlt}
                            className="size-9 rounded-md border object-cover"
                          />
                        ) : (
                          <span className="bg-muted size-9 rounded-md border" />
                        )}
                        {product.name}
                      </button>
                    </ProductSheet>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                  <TableCell>{[product.category, product.brand].filter(Boolean).join(" · ") || "-"}</TableCell>
                  <TableCell className="capitalize">{product.source}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(product.price)}</TableCell>
                  <TableCell className="text-right tabular-nums">{product.onHand - product.reserved}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>No products yet. Use Add product or import them from Integrations.</Empty>
      )}
    </div>
  );
}
