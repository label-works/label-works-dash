import { money } from "@/components/oms/ui";
import type { Order } from "@/lib/oms/types";

export function AirwayBill({ order, storeName }: { order: Order; storeName: string }) {
  return (
    <div className="flex h-[6in] w-[4in] flex-col gap-3 overflow-hidden border-2 border-black bg-white p-4 text-sm text-black">
      <div className="text-xl font-bold">{storeName}</div>
      <div>
        <div className="font-bold">TO: {order.customerName}</div>
        <div>+{order.phone}</div>
        <div>{order.address}</div>
        <div className="font-bold uppercase">{order.city}</div>
      </div>
      <div className="border-2 border-black p-2 text-center">
        <div className="text-xs">CASH ON DELIVERY</div>
        <div className="text-2xl font-bold">{money(order.total)}</div>
      </div>
      <div>
        <div>Order: {order.number}</div>
        <div>Rider: {order.shipment?.riderName}</div>
        {order.items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static printout
          <div key={index}>
            {item.qty} × {item.name}
          </div>
        ))}
      </div>
      {order.instructions && <div className="border border-black p-1 text-xs">Note: {order.instructions}</div>}
      <div className="mt-auto border-2 border-black p-3 text-center font-mono text-xl font-bold tracking-widest">
        {order.shipment?.tracking}
      </div>
    </div>
  );
}
