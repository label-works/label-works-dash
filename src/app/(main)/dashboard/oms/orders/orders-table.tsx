"use client";

import { useState, useTransition } from "react";

import { toast } from "sonner";

import { money } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Stage, stageLabel } from "@/lib/oms/stage";
import type { Order, Rider } from "@/lib/oms/types";

import { bulkOrderAction, createPicklist } from "../actions";
import { OrderActions } from "../order-actions";

export interface OrderRow {
  order: Order;
  stage: Stage;
  warnings: string[];
}

export function OrdersTable({ rows, riders }: { rows: OrderRow[]; riders: Rider[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, start] = useTransition();
  // Rows can leave the current tab after an action, so only count what is still visible.
  const chosen = rows.filter((row) => selected.includes(row.order.id));
  const ids = chosen.map((row) => row.order.id);
  const pick = (test: (row: OrderRow) => boolean) => chosen.filter(test).map((row) => row.order.id);

  const toConfirm = pick((row) => row.order.status === "new");
  const toCancel = pick((row) => row.order.status === "new" || row.order.status === "confirmed");
  const toPick = pick((row) => row.stage === "confirmed" && row.order.source !== "pos");
  const toPrint = pick((row) => row.order.shipment !== null);

  const run = (work: () => ReturnType<typeof createPicklist>) =>
    start(async () => {
      const result = await work();
      if (result?.error) return void toast.error(result.error);
      if (result?.ok) toast.success(result.ok);
      setSelected([]);
    });

  return (
    <div className="flex flex-col gap-3">
      {ids.length > 0 && (
        <div className="bg-muted flex flex-wrap items-center gap-2 rounded-lg border p-2">
          <span className="mr-auto pl-2 text-sm font-medium">{ids.length} selected</span>
          <Button
            size="sm"
            disabled={busy || !toConfirm.length}
            onClick={() => run(() => bulkOrderAction(toConfirm, "confirm"))}
          >
            Confirm ({toConfirm.length})
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !toPick.length}
            onClick={() => run(() => createPicklist(toPick))}
          >
            Create picklist ({toPick.length})
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!toPrint.length}
            onClick={() => window.open(`/labels?ids=${toPrint.join(",")}`, "_blank")}
          >
            Airway bills ({toPrint.length})
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={busy || !toCancel.length}
            onClick={() => run(() => bulkOrderAction(toCancel, "cancel"))}
          >
            Cancel ({toCancel.length})
          </Button>
        </div>
      )}
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all"
                  checked={rows.length > 0 && ids.length === rows.length}
                  onCheckedChange={(checked) => setSelected(checked ? rows.map((row) => row.order.id) : [])}
                />
              </TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ order, stage, warnings }) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${order.number}`}
                    checked={selected.includes(order.id)}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked ? [...current, order.id] : current.filter((item) => item !== order.id),
                      )
                    }
                  />
                </TableCell>
                <TableCell>
                  <div className="font-medium">{order.number}</div>
                  <div className="text-muted-foreground text-xs capitalize">{order.source}</div>
                </TableCell>
                <TableCell>
                  <div>{order.customerName}</div>
                  <div className="text-muted-foreground text-xs">
                    {order.phone} · {order.city}
                  </div>
                  {warnings.map((warning) => (
                    <Badge key={warning} variant="destructive" className="mt-1 mr-1">
                      {warning}
                    </Badge>
                  ))}
                </TableCell>
                <TableCell className="max-w-56 whitespace-normal">
                  {order.items.map((item) => `${item.qty} × ${item.name}`).join(", ")}
                  {order.instructions && (
                    <div className="text-muted-foreground mt-1 text-xs">Note: {order.instructions}</div>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">{money(order.total)}</TableCell>
                <TableCell>
                  <Badge variant={stage === "stock" ? "destructive" : "outline"}>{stageLabel(stage)}</Badge>
                </TableCell>
                <TableCell>
                  <OrderActions order={order} riders={riders} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
