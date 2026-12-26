import type { Metadata } from "next";

import { ActionButton } from "@/components/oms/forms";
import { Empty, PageHeader } from "@/components/oms/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listBatches } from "@/server/oms/batches";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

import { createBatch } from "../../actions";

export const metadata: Metadata = { title: "Return Batches · Label Works" };

// Add courier companies here as their adapters arrive.
const COURIERS = [{ id: "private-rider", name: "Private Rider" }];

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [batches, orders] = await Promise.all([listBatches(uid), listOrders(uid)]);
  const byId = new Map(orders.map((order) => [order.id, order]));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Return Batches" description="Group returns by courier, then scan them off on Return Orders." />
      <div className="flex flex-wrap gap-2">
        {COURIERS.map((courier) => {
          const waiting = orders.filter(
            (order) =>
              order.shipment?.courier === courier.id &&
              order.returnInfo &&
              !order.returnInfo.receivedAt &&
              !order.returnInfo.batchId,
          ).length;
          return (
            <ActionButton key={courier.id} variant="default" action={createBatch.bind(null, courier.id)}>
              New {courier.name} batch ({waiting})
            </ActionButton>
          );
        })}
      </div>
      {batches.length === 0 && <Empty>No batches yet.</Empty>}
      {batches.map((batch) => {
        const parcels = batch.orderIds.flatMap((orderId) => byId.get(orderId) ?? []);
        const done = parcels.filter((order) => order.returnInfo?.receivedAt).length;
        return (
          <Card key={batch.id}>
            <CardHeader>
              <CardTitle>
                {batch.number} · {COURIERS.find((item) => item.id === batch.courier)?.name ?? batch.courier}
              </CardTitle>
              <CardDescription>
                {new Date(batch.createdAt).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })} · {done} of{" "}
                {parcels.length} processed
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {parcels.map((order) => (
                <div key={order.id} className="flex justify-between gap-3 border-b py-1">
                  <span className="font-mono text-xs">{order.shipment?.tracking}</span>
                  <span>
                    {order.number} · {order.customerName}
                  </span>
                  <span className="capitalize">
                    {order.returnInfo?.receivedAt ? (order.returnInfo.outcome ?? "verified") : "waiting"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
