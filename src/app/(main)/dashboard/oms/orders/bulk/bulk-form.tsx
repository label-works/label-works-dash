"use client";

import { useActionState, useEffect, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BULK_COLUMNS, parseCsv } from "@/lib/oms/csv";

import { importOrders } from "../../actions";

const SAMPLE = `${BULK_COLUMNS.join(",")}\nAli Khan,03001234567,Lahore,"House 1, Street 2",YOUR-SKU,1,200,Call first\n`;

export function BulkForm() {
  const [state, action, busy] = useActionState(importOrders, null);
  const [csv, setCsv] = useState("");
  const rows = csv.trim() ? parseCsv(csv) : [];

  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.ok) {
      toast.success(state.ok);
      setCsv("");
    }
  }, [state]);

  return (
    <form action={action} onReset={(e) => e.preventDefault()} className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Upload or paste orders</CardTitle>
          <CardDescription>
            Columns: {BULK_COLUMNS.join(", ")}. Rows with the same phone and address become one order. Up to 100 orders.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label="CSV file"
              className="max-w-sm"
              onChange={async (e) => setCsv((await e.target.files?.[0]?.text()) ?? "")}
            />
            <Button asChild variant="outline">
              <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE)}`} download="bulk-orders.csv">
                Download sample
              </a>
            </Button>
          </div>
          <Textarea
            name="csv"
            aria-label="CSV rows"
            rows={8}
            className="font-mono text-xs"
            placeholder="Paste from Excel or Google Sheets, including the header row"
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
          />
          {state?.error && <p className="text-destructive text-sm">{state.error}</p>}
          {rows.length > 1 && (
            <div className="max-h-64 overflow-auto rounded-lg border">
              <table className="w-full text-xs [&_td]:border-t [&_td]:p-2 [&_th]:p-2 [&_th]:text-left">
                <thead>
                  <tr>
                    {rows[0].map((name, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
                      <th key={index}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1, 51).map((cells, row) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: preview of pasted rows
                    <tr key={row}>
                      {cells.map((cell, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
                        <td key={index}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Button type="submit" className="self-start" disabled={busy || rows.length < 2}>
            {busy ? "Creating…" : `Create orders from ${Math.max(0, rows.length - 1)} row(s)`}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
