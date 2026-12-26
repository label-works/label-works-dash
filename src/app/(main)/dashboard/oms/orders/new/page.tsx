import type { Metadata } from "next";

import { Empty, PageHeader } from "@/components/oms/ui";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";

import { type CustomerOption, OrderForm } from "./order-form";

export const metadata: Metadata = { title: "New order · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [products, orders] = await Promise.all([listProducts(uid), listOrders(uid)]);

  // A store's customers are the people on its orders, keyed by phone. Orders arrive newest first.
  const byPhone = new Map<string, CustomerOption>();
  for (const { phone, customerName, city, address, status } of orders) {
    if (!phone) continue;
    const entry = byPhone.get(phone) ?? { phone, customerName, city, address, orders: 0, returns: 0 };
    entry.orders += 1;
    if (status === "returned") entry.returns += 1;
    byPhone.set(phone, entry);
  }
  const customers = [...byPhone.values()].sort((a, b) => a.customerName.localeCompare(b.customerName));
  const options = products.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    available: product.onHand - product.reserved,
  }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title="New order" description="Cash on delivery order for your private rider." />
      {options.length ? (
        <OrderForm products={options} customers={customers} />
      ) : (
        <Empty>Add a product before creating an order.</Empty>
      )}
    </div>
  );
}
