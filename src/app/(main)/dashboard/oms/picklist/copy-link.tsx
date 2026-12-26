"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function CopyLink({ path }: { path: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
      toast.success("Link copied.");
    } catch {
      toast.error("Could not copy. Open the picklist and copy the address.");
    }
  }
  return (
    <Button size="sm" variant="outline" onClick={copy}>
      Copy link
    </Button>
  );
}
