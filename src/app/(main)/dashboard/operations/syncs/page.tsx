import type { Metadata } from "next";

import { Empty, PageHeader } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listSyncs } from "@/server/oms/integrations";
import { requireStoreUser } from "@/server/oms/page-user";

export const metadata: Metadata = { title: "Syncs · Label Works" };

export default async function Page() {
  const syncs = await listSyncs((await requireStoreUser()).uid);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Syncs" description="History of store imports." />
      {syncs.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {syncs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{new Date(log.at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}</TableCell>
                  <TableCell className="capitalize">{log.source}</TableCell>
                  <TableCell>
                    <Badge variant={log.ok ? "outline" : "destructive"}>{log.ok ? "Success" : "Failed"}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-normal">{log.message}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>Nothing synced yet.</Empty>
      )}
    </div>
  );
}
