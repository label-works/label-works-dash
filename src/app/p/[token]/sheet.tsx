import type { ReactNode } from "react";

import type { Picklist } from "@/lib/oms/types";

const table =
  "w-full border-collapse text-left [&_td]:border [&_td]:border-neutral-400 [&_td]:p-2 [&_td]:align-top [&_th]:border [&_th]:border-neutral-400 [&_th]:bg-neutral-100 [&_th]:p-2";

export function PicklistSheet({
  picklist,
  cancelled,
  qr,
  actions,
}: {
  picklist: Picklist;
  cancelled: Set<string>;
  qr: string;
  actions?: ReactNode;
}) {
  const notes = picklist.orders.filter((order) => order.instructions);
  const created = new Date(picklist.createdAt).toLocaleString("en-PK", { timeZone: "Asia/Karachi" });

  return (
    <div className="min-h-dvh bg-white text-sm text-black">
      <style>{"@page { margin: 10mm }"}</style>
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 print:max-w-none print:p-0">
        <header className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">Picklist {picklist.number}</h1>
            <p className="font-medium">{picklist.storeName}</p>
            <p className="text-neutral-600">Created {created}</p>
            <p>
              {picklist.orders.length} order(s) · {picklist.items.length} product(s) · {picklist.units} unit(s)
              {picklist.packedAt ? " · PACKED" : ""}
            </p>
            {actions}
          </div>
          {/* biome-ignore lint/performance/noImgElement: generated data URL */}
          <img src={qr} alt="QR code for this picklist" className="size-28 shrink-0" />
        </header>

        {cancelled.size > 0 && (
          <p className="border-2 border-black p-2 font-bold">
            Some orders were cancelled after this list was made. Do not pack the crossed out orders.
          </p>
        )}

        <section className="space-y-2">
          <h2 className="font-bold">1. Pick these items</h2>
          <table className={table}>
            <thead>
              <tr>
                <th className="w-10">✓</th>
                <th>Product</th>
                <th>Qty</th>
                <th>For orders</th>
              </tr>
            </thead>
            <tbody>
              {picklist.items.map((item) => (
                <tr key={`${item.sku}-${item.name}`} className="break-inside-avoid">
                  <td />
                  <td>
                    <div className="flex gap-2">
                      {item.imageUrl && (
                        // biome-ignore lint/performance/noImgElement: images come from any store or repo
                        <img src={item.imageUrl} alt="" className="size-10 border object-cover" />
                      )}
                      <div>
                        <div className="font-medium">{item.name}</div>
                        <div className="font-mono text-xs">{item.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-xl font-bold">{item.qty}</td>
                  <td className="text-xs">{item.orders.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold">2. Pack each order</h2>
          <table className={table}>
            <thead>
              <tr>
                <th className="w-10">✓</th>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>COD</th>
              </tr>
            </thead>
            <tbody>
              {picklist.orders.map((order) => (
                <tr key={order.id} className={`break-inside-avoid ${cancelled.has(order.id) ? "line-through" : ""}`}>
                  <td />
                  <td className="font-bold">{order.number}</td>
                  <td>
                    {order.customerName}
                    <div className="text-xs">
                      {order.city} · {order.phone}
                    </div>
                  </td>
                  <td>
                    {order.lines.map((line) => (
                      <div key={line}>{line}</div>
                    ))}
                    {order.instructions && (
                      <div className="mt-1 border border-black p-1 font-medium">{order.instructions}</div>
                    )}
                  </td>
                  <td>Rs {order.amount.toLocaleString("en-PK")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {notes.length > 0 && <p className="font-medium">{notes.length} order(s) have customer instructions.</p>}
        </section>

        <footer className="mt-6 grid grid-cols-2 gap-8 pt-6">
          <div className="border-t border-black pt-1">Picked by / time</div>
          <div className="border-t border-black pt-1">Packed by / time</div>
        </footer>
      </div>
    </div>
  );
}
