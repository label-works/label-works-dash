"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { ScanBarcode } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { scanReturn } from "../actions";

/** A barcode scanner types the number and presses Enter, so parcels can be scanned one after another. */
export function ScanForm() {
  const [state, action, busy] = useActionState(scanReturn, null);
  const [outcome, setOutcome] = useState("verified");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.ok) toast.success(state.ok);
    input.current?.focus();
  }, [state]);

  return (
    <Card>
      <CardContent>
        <form action={action} className="flex flex-wrap items-center gap-3">
          <ScanBarcode className="size-5" />
          <Input
            ref={input}
            name="code"
            aria-label="Tracking or order number"
            placeholder="Scan or type tracking number"
            className="min-w-56 flex-1"
            autoComplete="off"
            autoFocus
            required
          />
          <input type="hidden" name="outcome" value={outcome} />
          <NativeSelect aria-label="Condition" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
            <NativeSelectOption value="verified">Verified (back to stock)</NativeSelectOption>
            <NativeSelectOption value="damaged">Damaged (claim)</NativeSelectOption>
            <NativeSelectOption value="missing">Missing (claim)</NativeSelectOption>
          </NativeSelect>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Receive"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
