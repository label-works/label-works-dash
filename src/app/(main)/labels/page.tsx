import { PrintButton } from "@/app/(main)/label/[id]/print-button";
import { AirwayBill } from "@/components/oms/airway-bill";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

export default async function Page({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const user = await requireStoreUser();
  const ids = new Set((await searchParams).ids?.split(",") ?? []);
  const orders = (await listOrders(user.uid)).filter((order) => ids.has(order.id) && order.shipment);

  return (
    <div className="flex flex-col items-center gap-4 p-4 print:gap-0 print:p-0">
      <style>{"@page { size: 4in 6in; margin: 0 }"}</style>
      <PrintButton />
      {orders.map((order) => (
        <div key={order.id} className="break-after-page">
          <AirwayBill order={order} storeName={user.name} />
        </div>
      ))}
    </div>
  );
}
