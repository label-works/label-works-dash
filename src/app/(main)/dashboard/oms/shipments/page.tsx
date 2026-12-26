import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listRiders } from "@/server/oms/riders";

import { OrderActions } from "../order-actions";

export const metadata: Metadata = { title: "Shipments · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [orders, riders] = await Promise.all([listOrders(uid), listRiders(uid)]);
  const shipments = orders.filter((order) => order.shipment);
  const sum = (list: typeof orders) => list.reduce((total, order) => total + order.total, 0);
  const delivered = shipments.filter((order) => order.status === "delivered");
  const stats = [
    { label: "On the way", value: String(shipments.filter((order) => order.status === "shipped").length) },
    { label: "Cash to collect from riders", value: money(sum(delivered.filter((order) => !order.cashReceived))) },
    { label: "Cash received", value: money(sum(delivered.filter((order) => order.cashReceived))) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Shipments" />
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      {shipments.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tracking</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Rider</TableHead>
                <TableHead className="text-right">COD</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shipments.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs">{order.shipment?.tracking}</TableCell>
                  <TableCell>
                    <div className="font-medium">{order.number}</div>
                    <div className="text-muted-foreground text-xs">
                      {order.customerName} · {order.city}
                    </div>
                  </TableCell>
                  <TableCell>{order.shipment?.riderName}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <OrderActions order={order} riders={riders} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>No shipments yet. Confirm an order and book it with a rider.</Empty>
      )}
    </div>
  );
}
