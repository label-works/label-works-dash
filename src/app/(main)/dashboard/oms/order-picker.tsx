"use client";

import { useState, useTransition } from "react";

import { toast } from "sonner";

import { money } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Order, Rider } from "@/lib/oms/types";

import { createPicklist, dispatchOrders } from "./actions";

/** Checkbox list of orders, used to build a picklist and to dispatch with a rider. */
export function OrderPicker({
  mode,
  orders,
  riders = [],
}: {
  mode: "pick" | "dispatch";
  orders: Order[];
  riders?: Rider[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [riderId, setRiderId] = useState(riders[0]?.id ?? "");
  const [busy, start] = useTransition();
  const chosen = orders.filter((order) => selected.includes(order.id));
  const all = orders.length > 0 && chosen.length === orders.length;

  const run = (work: () => ReturnType<typeof createPicklist>) =>
    start(async () => {
      const result = await work();
      if (result?.error) return void toast.error(result.error);
      if (result?.ok) toast.success(result.ok);
      setSelected([]);
    });

  const ids = chosen.map((order) => order.id);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground mr-auto text-sm">
          {chosen.length} selected · {money(chosen.reduce((sum, order) => sum + order.total, 0))}
        </span>
        {mode === "pick" ? (
          <Button disabled={busy || !ids.length} onClick={() => run(() => createPicklist(ids))}>
            {busy ? "Creating…" : "Create picklist"}
          </Button>
        ) : (
          <>
            <NativeSelect aria-label="Rider" value={riderId} onChange={(e) => setRiderId(e.target.value)}>
              {riders.length === 0 && <NativeSelectOption value="">No active rider</NativeSelectOption>}
              {riders.map((rider) => (
                <NativeSelectOption key={rider.id} value={rider.id}>
                  {rider.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Button disabled={busy || !ids.length || !riderId} onClick={() => run(() => dispatchOrders(ids, riderId))}>
              {busy ? "Dispatching…" : "Dispatch and create load sheet"}
            </Button>
          </>
        )}
      </div>
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all"
                  checked={all}
                  onCheckedChange={(checked) => setSelected(checked ? orders.map((order) => order.id) : [])}
                />
              </TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead className="text-right">COD</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${order.number}`}
                    checked={selected.includes(order.id)}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked ? [...current, order.id] : current.filter((id) => id !== order.id),
                      )
                    }
                  />
                </TableCell>
                <TableCell className="font-medium">
                  {order.number}
                  {order.instructions && (
                    <Badge variant="secondary" className="ml-2" title={order.instructions}>
                      Instruction
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {order.customerName}
                  <div className="text-muted-foreground text-xs">{order.city}</div>
                </TableCell>
                <TableCell className="max-w-72 whitespace-normal">
                  {order.items.map((item) => `${item.qty} × ${item.name}`).join(", ")}
                </TableCell>
                <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
