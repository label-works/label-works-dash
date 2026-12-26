import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { stageLabel, stageOf } from "@/lib/oms/stage";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

export const metadata: Metadata = { title: "Tracking · Label Works" };

const date = (value: number) => new Date(value).toLocaleString("en-PK", { timeZone: "Asia/Karachi" });

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { uid } = await requireStoreUser();
  const q = (await searchParams).q?.trim().toUpperCase() ?? "";
  const orders = q ? await listOrders(uid) : [];
  const found = orders.filter(
    (order) => order.shipment?.tracking === q || order.number === q || order.phone.endsWith(q.replace(/^0/, "")),
  );

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageHeader title="Tracking" description="Search by tracking number, order number or phone." />
      <form className="flex gap-2">
        <Input name="q" aria-label="Search" defaultValue={q} placeholder="PR-1A2B3C4D or LW-1001" autoFocus />
        <Button type="submit">Track</Button>
      </form>
      {q && found.length === 0 && <Empty>Nothing found for {q}.</Empty>}
      {found.map((order) => {
        const events = [
          { label: "Order placed", at: order.createdAt },
          { label: "Packed", at: order.packedAt },
          { label: `Booked with ${order.shipment?.riderName}`, at: order.shipment?.bookedAt },
          { label: `Return started: ${order.returnInfo?.reason}`, at: order.returnInfo?.startedAt },
          { label: `Return received (${order.returnInfo?.outcome ?? "verified"})`, at: order.returnInfo?.receivedAt },
        ].filter((event) => event.at);
        return (
          <Card key={order.id}>
            <CardHeader>
              <CardTitle>
                {order.number} · {stageLabel(stageOf(order, new Map()))}
              </CardTitle>
              <CardDescription>
                {order.customerName} · {order.city} · {money(order.total)}
                {order.shipment ? ` · ${order.shipment.tracking}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-3 border-l pl-4">
                {events.map((event) => (
                  <li key={event.label}>
                    <div className="font-medium">{event.label}</div>
                    <div className="text-muted-foreground text-xs">{date(event.at as number)}</div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
