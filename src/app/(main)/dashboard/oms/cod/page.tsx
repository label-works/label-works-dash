import type { Metadata } from "next";

import { ActionForm } from "@/components/oms/forms";
import { Empty, money, PageHeader, TextInput } from "@/components/oms/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listSettlements } from "@/server/oms/cod";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

import { settleCash } from "../actions";

export const metadata: Metadata = { title: "COD · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [orders, settlements] = await Promise.all([listOrders(uid), listSettlements(uid)]);
  const pending = orders.filter((order) => order.status === "delivered" && !order.cashReceived);
  const riders = [...new Set(pending.map((order) => order.shipment?.riderId ?? ""))];
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const onTheWay = sum(orders.filter((order) => order.status === "shipped").map((order) => order.total));
  const stats = [
    { label: "Out for delivery", value: money(onTheWay) },
    { label: "Delivered, cash with riders", value: money(sum(pending.map((order) => order.total))) },
    { label: "Cash received", value: money(sum(settlements.map((item) => item.received))) },
    { label: "Short (difference)", value: money(sum(settlements.map((item) => item.expected - item.received))) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="COD" description="Cash on delivery: what riders hold and what they have handed over." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      {riders.length === 0 && <Empty>No cash waiting with riders.</Empty>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {riders.map((riderId) => {
          const mine = pending.filter((order) => (order.shipment?.riderId ?? "") === riderId);
          return (
            <Card key={riderId}>
              <CardHeader>
                <CardTitle>{mine[0].shipment?.riderName}</CardTitle>
                <CardDescription>
                  {mine.length} order(s) · to collect {money(sum(mine.map((order) => order.total)))}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ActionForm action={settleCash} submit="Receive cash">
                  <div className="flex flex-col gap-2">
                    {mine.map((order) => (
                      <label key={order.id} className="flex items-center gap-3 rounded-lg border p-2">
                        <input
                          type="checkbox"
                          name="orderId"
                          value={order.id}
                          defaultChecked
                          className="accent-primary"
                        />
                        <span className="font-medium">{order.number}</span>
                        <span className="text-muted-foreground flex-1 truncate">{order.customerName}</span>
                        <span className="tabular-nums">{money(order.total)}</span>
                      </label>
                    ))}
                  </div>
                  <TextInput label="Amount received (Rs)" name="received" type="number" min={0} step="any" required />
                  <TextInput label="Note (optional)" name="note" placeholder="Reason for any difference" />
                </ActionForm>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <h2 className="font-medium">Cash history</h2>
      {settlements.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Rider</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead className="text-right">Expected</TableHead>
                <TableHead className="text-right">Received</TableHead>
                <TableHead className="text-right">Difference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlements.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.number}</TableCell>
                  <TableCell>
                    {new Date(item.createdAt).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                  </TableCell>
                  <TableCell>
                    {item.riderName}
                    {item.note && <div className="text-muted-foreground text-xs">{item.note}</div>}
                  </TableCell>
                  <TableCell className="max-w-48 whitespace-normal">{item.orderNumbers.join(", ")}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(item.expected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(item.received)}</TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${item.received < item.expected ? "text-destructive" : ""}`}
                  >
                    {money(item.received - item.expected)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>Nothing received yet.</Empty>
      )}
    </div>
  );
}
