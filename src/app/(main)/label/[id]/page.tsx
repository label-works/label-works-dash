import { notFound } from "next/navigation";

import { AirwayBill } from "@/components/oms/airway-bill";
import { getOrder } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";

import { PrintButton } from "./print-button";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStoreUser();
  const order = await getOrder(user.uid, (await params).id);
  if (!order?.shipment) notFound();

  return (
    <div className="flex min-h-dvh flex-col items-center gap-4 p-4 print:min-h-0 print:p-0">
      <style>{"@page { size: 4in 6in; margin: 0 }"}</style>
      <PrintButton />
      <AirwayBill order={order} storeName={user.name} />
    </div>
  );
}
