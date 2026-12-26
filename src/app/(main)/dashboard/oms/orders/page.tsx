import Link from "next/link";

import type { Metadata } from "next";

import { Empty, PageHeader } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { STAGES, type Stage, stageLabel, stageOf } from "@/lib/oms/stage";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";
import { listRiders } from "@/server/oms/riders";

import { OrdersTable } from "./orders-table";

export const metadata: Metadata = { title: "Orders · Label Works" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { uid } = await requireStoreUser();
  const [{ status = "all" }, orders, riders, products] = await Promise.all([
    searchParams,
    listOrders(uid),
    listRiders(uid),
    listProducts(uid),
  ]);
  const available = new Map(products.map((product) => [product.id, product.onHand - product.reserved]));
  const stages = new Map<string, Stage>(orders.map((order) => [order.id, stageOf(order, available)]));
  const visible = orders.filter((order) => status === "all" || stages.get(order.id) === status);
  const count = (stage: string) => orders.filter((order) => stages.get(order.id) === stage).length;

  // Warnings that help spot fake or repeated orders.
  const warnings = (order: (typeof orders)[number]) => {
    const others = orders.filter((other) => other.id !== order.id && other.phone === order.phone);
    const returns = others.filter((other) => other.status === "returned").length;
    const list: string[] = [];
    if (returns) list.push(`${returns} past return(s)`);
    if (order.status === "new" && others.some((other) => other.status === "new" || other.status === "confirmed")) {
      list.push("Another open order");
    }
    if (order.status === "new" && order.address.length < 15) list.push("Short address");
    return list;
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Orders" description={`${orders.length} orders`}>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/oms/orders/bulk">Bulk orders</Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/oms/orders/new">New order</Link>
          </Button>
        </div>
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        {[{ id: "all", label: "All" }, ...STAGES].map(({ id, label }) => (
          <Button key={id} asChild size="sm" variant={status === id ? "default" : "outline"}>
            <Link href={id === "all" ? "/dashboard/oms/orders" : `/dashboard/oms/orders?status=${id}`}>
              {label}
              <span className="tabular-nums opacity-60">{id === "all" ? orders.length : count(id)}</span>
            </Link>
          </Button>
        ))}
      </div>
      {visible.length ? (
        <OrdersTable
          key={status}
          riders={riders}
          rows={visible.map((order) => ({ order, stage: stages.get(order.id) ?? "new", warnings: warnings(order) }))}
        />
      ) : (
        <Empty>No orders here yet.</Empty>
      )}
    </div>
  );
}
