import Link from "next/link";

import { ActionButton, ActionForm } from "@/components/oms/forms";
import { money } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { type Order, RETURN_REASONS, type Rider } from "@/lib/oms/types";

import { bookShipment, orderAction, startReturn } from "./actions";

export function OrderActions({ order, riders }: { order: Order; riders: Rider[] }) {
  const act = (action: Parameters<typeof orderAction>[1]) => orderAction.bind(null, order.id, action);
  const message = `Assalam o alaikum ${order.customerName}, please reply YES to confirm order ${order.number} for ${money(order.total)} (cash on delivery).`;
  const active = riders.filter((rider) => rider.active);

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {order.status === "new" && (
        <>
          <Button asChild size="sm" variant="outline">
            <a
              href={`https://wa.me/${order.phone}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </Button>
          <ActionButton action={act("confirm")}>Confirm</ActionButton>
        </>
      )}
      {order.source === "pos" && order.status === "confirmed" && (
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/oms/pos">Deliver from POS</Link>
        </Button>
      )}
      {order.source !== "pos" &&
        order.status === "confirmed" &&
        (active.length ? (
          <ActionForm action={bookShipment.bind(null, order.id)} submit="Book" className="flex gap-2">
            <NativeSelect name="riderId" aria-label="Rider">
              {active.map((rider) => (
                <NativeSelectOption key={rider.id} value={rider.id}>
                  {rider.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </ActionForm>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/oms/couriers">Add a rider</Link>
          </Button>
        ))}
      {(order.status === "new" || order.status === "confirmed") && (
        <ActionButton variant="ghost" action={act("cancel")}>
          Cancel
        </ActionButton>
      )}
      {order.shipment && (
        <Button asChild size="sm" variant="outline">
          <Link href={`/label/${order.id}`} target="_blank">
            Airway bill
          </Link>
        </Button>
      )}
      {order.status === "shipped" && <ActionButton action={act("delivered")}>Delivered</ActionButton>}
      {(order.status === "shipped" || order.status === "delivered") && (
        <ActionForm action={startReturn.bind(null, order.id)} submit="Return" className="flex gap-2">
          <NativeSelect name="reason" aria-label="Return reason">
            {RETURN_REASONS.map((reason) => (
              <NativeSelectOption key={reason} value={reason}>
                {reason}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </ActionForm>
      )}
      {order.status === "delivered" && !order.cashReceived && (
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/oms/cod">Collect cash</Link>
        </Button>
      )}
    </div>
  );
}
