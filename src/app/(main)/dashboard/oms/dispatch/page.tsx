import type { Metadata } from "next";

import { Empty, PageHeader } from "@/components/oms/ui";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listRiders } from "@/server/oms/riders";

import { OrderPicker } from "../order-picker";

export const metadata: Metadata = { title: "Dispatch · Label Works" };

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [orders, riders] = await Promise.all([listOrders(uid), listRiders(uid)]);
  const packed = orders.filter(
    (order) => (order.status === "confirmed" && order.packedAt) || (order.status === "shipped" && !order.loadSheetId),
  );
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Dispatch"
        description="Packed and booked orders. Choose a rider and hand them over in one go."
      />
      {packed.length ? (
        <OrderPicker mode="dispatch" orders={packed} riders={riders.filter((rider) => rider.active)} />
      ) : (
        <Empty>Nothing to dispatch. Send orders to the packing center from the Picklist.</Empty>
      )}
    </div>
  );
}
