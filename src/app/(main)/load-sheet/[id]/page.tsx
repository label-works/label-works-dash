import { notFound } from "next/navigation";

import { PrintButton } from "@/app/(main)/label/[id]/print-button";
import { money } from "@/components/oms/ui";
import { getLoadSheet } from "@/server/oms/fulfillment";
import { requireStoreUser } from "@/server/oms/page-user";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStoreUser();
  const sheet = await getLoadSheet(user.uid, (await params).id);
  if (!sheet) notFound();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 bg-white p-6 text-sm text-black">
      <div className="flex justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Load Sheet {sheet.number}</h1>
          <p>
            {user.name} · Rider: {sheet.riderName} ·{" "}
            {new Date(sheet.createdAt).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
          </p>
        </div>
        <PrintButton />
      </div>
      <table className="w-full border-collapse [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2 [&_th]:text-left">
        <thead>
          <tr>
            <th>#</th>
            <th>Order / Tracking</th>
            <th>Customer</th>
            <th>Address</th>
            <th>COD</th>
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, index) => (
            <tr key={row.tracking}>
              <td>{index + 1}</td>
              <td>
                {row.orderNumber}
                <br />
                {row.tracking}
              </td>
              <td>
                {row.customerName}
                <br />+{row.phone}
              </td>
              <td>
                {row.address}, {row.city}
              </td>
              <td>{money(row.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="font-bold">
        Parcels: {sheet.rows.length} · COD total: {money(sheet.total)}
      </p>
      <div className="mt-10 flex justify-between">
        <span>Handed over by: ______________</span>
        <span>Rider signature: ______________</span>
      </div>
    </div>
  );
}
