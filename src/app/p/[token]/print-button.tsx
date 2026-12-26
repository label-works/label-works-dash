"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

import { printed } from "./actions";

export function PrintPicklist({ token }: { token: string }) {
  return (
    <Button
      className="print:hidden"
      onClick={() => {
        void printed(token);
        window.print();
      }}
    >
      <Printer />
      Print picklist
    </Button>
  );
}
