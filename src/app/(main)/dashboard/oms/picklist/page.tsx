import Link from "next/link";

import type { Metadata } from "next";

import { ActionButton } from "@/components/oms/forms";
import { Empty, PageHeader } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listOrders } from "@/server/oms/orders";
import { requireStoreUser } from "@/server/oms/page-user";
import { listPicklists } from "@/server/oms/picklists";

import { picklistAction } from "../actions";
import { OrderPicker } from "../order-picker";
import { CopyLink } from "./copy-link";

export const metadata: Metadata = { title: "Picklist · Label Works" };

const date = (value: number | null) =>
  value
    ? new Date(value).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })
    : "-";

export default async function Page() {
  const { uid } = await requireStoreUser();
  const [orders, picklists] = await Promise.all([listOrders(uid), listPicklists(uid)]);
  const waiting = orders.filter(
    (order) => order.status === "confirmed" && order.source !== "pos" && !order.picklistId && !order.packedAt,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Picklist"
        description="Make a picklist, print or share it, then send it to the packing center."
      />

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Ready to pick ({waiting.length})</h2>
        {waiting.length ? (
          <OrderPicker mode="pick" orders={waiting} />
        ) : (
          <Empty>No orders waiting. Confirmed orders appear here.</Empty>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Picklists</h2>
        {picklists.length ? (
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Picklist</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last printed</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {picklists.map((list) => (
                  <TableRow key={list.id}>
                    <TableCell className="font-medium">{list.number}</TableCell>
                    <TableCell>{date(list.createdAt)}</TableCell>
                    <TableCell>
                      {date(list.lastPrintedAt)}
                      {list.printCount > 0 && (
                        <span className="text-muted-foreground block text-xs">Printed {list.printCount} time(s)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{list.orders.length}</TableCell>
                    <TableCell className="text-right tabular-nums">{list.units}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{list.packedAt ? "Packing center" : "To pick"}</Badge>
                      {!list.linkEnabled && <span className="text-muted-foreground block text-xs">Link off</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-2">
                        {list.linkEnabled && (
                          <>
                            <Button asChild size="sm">
                              <Link href={`/p/${list.token}`} target="_blank">
                                Open / Print
                              </Link>
                            </Button>
                            <CopyLink path={`/p/${list.token}`} />
                          </>
                        )}
                        {!list.packedAt && (
                          <ActionButton action={picklistAction.bind(null, list.id, "packed")}>
                            Send to packing
                          </ActionButton>
                        )}
                        <ActionButton
                          variant="ghost"
                          action={picklistAction.bind(null, list.id, list.linkEnabled ? "disable" : "enable")}
                        >
                          {list.linkEnabled ? "Turn link off" : "Turn link on"}
                        </ActionButton>
                        {!list.packedAt && (
                          <ActionButton variant="ghost" action={picklistAction.bind(null, list.id, "delete")}>
                            Delete
                          </ActionButton>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty>No picklists yet.</Empty>
        )}
      </section>
    </div>
  );
}
