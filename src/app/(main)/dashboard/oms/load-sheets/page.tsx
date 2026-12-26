import Link from "next/link";

import type { Metadata } from "next";

import { Empty, money, PageHeader } from "@/components/oms/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listLoadSheets } from "@/server/oms/fulfillment";
import { requireStoreUser } from "@/server/oms/page-user";

export const metadata: Metadata = { title: "Load Sheets · Label Works" };

export default async function Page() {
  const sheets = await listLoadSheets((await requireStoreUser()).uid);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Load Sheets" description="What was handed to each rider." />
      {sheets.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sheet</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Rider</TableHead>
                <TableHead className="text-right">Parcels</TableHead>
                <TableHead className="text-right">COD total</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sheets.map((sheet) => (
                <TableRow key={sheet.id}>
                  <TableCell className="font-medium">{sheet.number}</TableCell>
                  <TableCell>
                    {new Date(sheet.createdAt).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                  </TableCell>
                  <TableCell>{sheet.riderName}</TableCell>
                  <TableCell className="text-right tabular-nums">{sheet.rows.length}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(sheet.total)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/load-sheet/${sheet.id}`} target="_blank">
                        Print
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>No load sheets yet. They are created when you dispatch.</Empty>
      )}
    </div>
  );
}
