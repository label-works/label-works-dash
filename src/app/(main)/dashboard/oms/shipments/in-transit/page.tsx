import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listRiders } from "@/server/oms/riders";

import { OrderActions } from "../../order-actions";

export const metadata: Metadata = { title: "In Transit · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [orders, riders] = await Promise.all([listOrders(uid), listRiders(uid)]);
  const moving = orders.filter((order) => order.status === "shipped");
  const days = (from: number) => Math.floor((Date.now() - from) / 86_400_000);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="In Transit" description={`${moving.length} parcel(s) not yet delivered or returned.`} />
      {moving.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tracking</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Rider</TableHead>
                <TableHead>Days</TableHead>
                <TableHead className="text-right">COD</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {moving.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs">{order.shipment?.tracking}</TableCell>
                  <TableCell>
                    {order.customerName}
                    <div className="text-muted-foreground text-xs">
                      {order.number} · {order.city}
                    </div>
                  </TableCell>
                  <TableCell>{order.shipment?.riderName}</TableCell>
                  <TableCell>{days(order.shipment?.bookedAt ?? order.createdAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
                  <TableCell>
                    <OrderActions order={order} riders={riders} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>Nothing in transit.</Empty>
      )}
    </div>
  );
}
