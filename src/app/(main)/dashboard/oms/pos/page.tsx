import type { Metadata } from "next";

import { ActionButton } from "@/components/oms/forms";
import { Empty, money, PageHeader } from "@/components/oms/ui";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";

import { completeSale, orderAction } from "../actions";
import { PosForm } from "./pos-form";

export const metadata: Metadata = { title: "POS · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [products, orders] = await Promise.all([listProducts(uid), listOrders(uid)]);
  const pending = orders.filter((order) => order.source === "pos" && order.status === "confirmed");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="POS" description="Sales you hand over or deliver yourself, straight from your stock." />
      {products.length ? (
        <PosForm
          products={products.map((product) => ({
            id: product.id,
            name: product.name,
            sku: product.sku,
            price: product.price,
            imageUrl: product.imageUrl,
            available: product.onHand - product.reserved,
          }))}
        />
      ) : (
        <Empty>Add products first.</Empty>
      )}
      {pending.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-medium">Waiting for our delivery ({pending.length})</h2>
          {pending.map((order) => (
            <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div>
                <div className="font-medium">
                  {order.number} · {order.customerName} · {money(order.total)}
                </div>
                <div className="text-muted-foreground text-xs">
                  {order.phone} · {order.address}, {order.city}
                </div>
              </div>
              <div className="flex gap-2">
                <ActionButton action={completeSale.bind(null, order.id)}>Delivered and paid</ActionButton>
                <ActionButton variant="ghost" action={orderAction.bind(null, order.id, "cancel")}>
                  Cancel
                </ActionButton>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
