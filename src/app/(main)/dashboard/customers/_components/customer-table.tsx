"use client";

import { useState, useTransition } from "react";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Customer } from "@/server/customers";

import { approve, changeStatus } from "../actions";

function Row({ customer }: { customer: Customer }) {
  const [pending, start] = useTransition();
  const [code, setCode] = useState<{ otp: string; whatsappUrl: string } | null>(null);
  const open = customer.status === "pending" || customer.status === "approved";
  const closed = customer.status === "rejected" || customer.status === "suspended";

  const onApprove = () =>
    start(async () => {
      const result = await approve(customer.uid);
      if ("error" in result) toast.error(result.error);
      else setCode(result);
    });

  const onStatus = (status: "pending" | "rejected" | "suspended") =>
    start(async () => {
      setCode(null);
      await changeStatus(customer.uid, status);
    });

  return (
    <TableRow>
      <TableCell>
        <div className="font-medium">{customer.name}</div>
        <div className="text-muted-foreground text-xs">{customer.email}</div>
      </TableCell>
      <TableCell>{customer.phone ? `+${customer.phone}` : "Not added"}</TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
          {customer.status}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {code && (
            <Button asChild size="sm">
              <a href={code.whatsappUrl} target="_blank" rel="noreferrer">
                Send {code.otp} on WhatsApp
              </a>
            </Button>
          )}
          {open && (
            <Button size="sm" variant="secondary" disabled={pending || !customer.phone} onClick={onApprove}>
              {customer.status === "approved" ? "New code" : "Approve"}
            </Button>
          )}
          {open && (
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => onStatus("rejected")}>
              Reject
            </Button>
          )}
          {customer.status === "verified" && (
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => onStatus("suspended")}>
              Suspend
            </Button>
          )}
          {closed && (
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => onStatus("pending")}>
              Reopen
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function CustomerTable({ customers, empty }: { customers: Customer[]; empty: string }) {
  if (!customers.length) {
    return (
      <div className="text-muted-foreground rounded-xl border border-dashed p-12 text-center text-sm">{empty}</div>
    );
  }
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>WhatsApp</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <Row key={customer.uid} customer={customer} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
