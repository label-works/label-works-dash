import Link from "next/link";

import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { stageLabel, stageOf } from "@/lib/oms/stage";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listProducts } from "@/server/oms/products";

export const metadata: Metadata = { title: "Dashboard · Label Works" };

const DAY = 86_400_000;
/** Pakistan has no daylight saving, so a fixed offset gives the local day. */
const dayNumber = (at: number) => Math.floor((at + 5 * 3_600_000) / DAY);

function Stat({ title, value, hint, href }: { title: string; value: string | number; hint: string; href: string }) {
  return (
    <Link href={href} className="focus-visible:ring-ring rounded-xl focus-visible:ring-2">
      <Card className="hover:bg-muted/40 h-full">
        <CardHeader>
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
          <p className="text-muted-foreground text-sm">{hint}</p>
        </CardHeader>
      </Card>
    </Link>
  );
}

export default async function Page() {
  const user = await requireStoreUser();
  const [orders, products] = await Promise.all([listOrders(user.uid), listProducts(user.uid)]);
  const available = new Map(products.map((product) => [product.id, product.onHand - product.reserved]));

  const today = dayNumber(Date.now());
  const todays = orders.filter((order) => dayNumber(order.createdAt) === today && order.status !== "cancelled");
  const fresh = orders.filter((order) => order.status === "new");
  const shipped = orders.filter((order) => order.status === "shipped");
  const unpaid = orders.filter((order) => order.status === "delivered" && !order.cashReceived);
  const low = products.filter((product) => product.onHand - product.reserved <= product.reorderAt);
  const sum = (list: typeof orders) => list.reduce((total, order) => total + order.total, 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboard" description={`Welcome, ${user.name}.`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat title="Today's orders" value={todays.length} hint={money(sum(todays))} href="/dashboard/oms/orders" />
        <Stat title="Waiting to confirm" value={fresh.length} hint="New orders" href="/dashboard/oms/orders" />
        <Stat
          title="In transit"
          value={shipped.length}
          hint={money(sum(shipped))}
          href="/dashboard/oms/shipments/in-transit"
        />
        <Stat
          title="COD to collect"
          value={money(sum(unpaid))}
          hint={`${unpaid.length} delivered orders`}
          href="/dashboard/oms/cod"
        />
        <Stat
          title="Low stock"
          value={low.length}
          hint={`${products.length} products`}
          href="/dashboard/oms/inventory"
        />
        <Stat
          title="On the website"
          value={products.filter((product) => product.published).length}
          hint={`${orders.filter((order) => order.source === "website").length} website orders`}
          href="/dashboard/website"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.slice(0, 8).map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.number}</TableCell>
                    <TableCell>{order.customerName}</TableCell>
                    <TableCell>{order.city}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{stageLabel(stageOf(order, available))}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Empty>No orders yet.</Empty>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
