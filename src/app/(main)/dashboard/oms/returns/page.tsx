import type { Metadata } from "next";

import { ActionButton } from "@/components/oms/forms";
import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

import { orderAction } from "../actions";
import { ScanForm } from "./scan-form";

export const metadata: Metadata = { title: "Returns · Label Works" };

export default async function Page() {
  const orders = await listOrders((await requireStoreUser()).uid);
  const returns = orders.filter((order) => order.status === "returned");
  const shipped = orders.filter((order) => order.shipment).length;
  const waiting = returns.filter((order) => order.returnInfo && !order.returnInfo.receivedAt).length;
  const stats = [
    { label: "On the way back", value: String(waiting) },
    { label: "Open claims", value: String(returns.filter((order) => order.returnInfo?.claim === "open").length) },
    { label: "Return rate", value: shipped ? `${Math.round((returns.length / shipped) * 100)}%` : "-" },
    { label: "Refunds due", value: String(returns.filter((order) => order.returnInfo?.refundDue).length) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Returns" description="Receive parcels that come back. Good ones return to stock." />
      <ScanForm />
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
      {returns.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>State</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {returns.map((order) => {
                const info = order.returnInfo;
                const pending = info && !info.receivedAt;
                let state = "Verified, in stock";
                if (pending) state = "On the way";
                else if (info?.outcome === "missing") state = "Missing";
                else if (info?.damaged) state = "Damaged";
                if (info?.claim) state += ` · claim ${info.claim}`;
                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.number}</TableCell>
                    <TableCell>
                      {order.customerName}
                      <div className="text-muted-foreground text-xs">{order.phone}</div>
                    </TableCell>
                    <TableCell className="max-w-56 whitespace-normal">
                      {order.items.map((item) => `${item.qty} × ${item.name}`).join(", ")}
                    </TableCell>
                    <TableCell>{info?.reason ?? "-"}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
                    <TableCell>
                      <Badge variant={info?.claim === "open" ? "destructive" : "outline"}>{state}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-2">
                        {pending && (
                          <>
                            <ActionButton action={orderAction.bind(null, order.id, "verified")}>Verified</ActionButton>
                            <ActionButton variant="ghost" action={orderAction.bind(null, order.id, "damaged")}>
                              Damaged
                            </ActionButton>
                            <ActionButton variant="ghost" action={orderAction.bind(null, order.id, "missing")}>
                              Missing
                            </ActionButton>
                          </>
                        )}
                        {info?.claim === "open" && (
                          <ActionButton variant="outline" action={orderAction.bind(null, order.id, "settled")}>
                            Claim settled
                          </ActionButton>
                        )}
                        {info?.refundDue && (
                          <ActionButton variant="outline" action={orderAction.bind(null, order.id, "refunded")}>
                            Mark refunded
                          </ActionButton>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>No returns.</Empty>
      )}
    </div>
  );
}
