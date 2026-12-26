"use client";

import { siGoogle } from "simple-icons";
import { toast } from "sonner";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { authErrorMessage, loginWithGoogle } from "@/lib/firebase/session";

export function GoogleButton() {
  return (
    <Button
      variant="secondary"
      type="button"
      size="lg"
      className="w-full border"
      onClick={() => loginWithGoogle().catch((error) => toast.error(authErrorMessage(error)))}
    >
      <SimpleIcon icon={siGoogle} className="size-4" />
      Continue with Google
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="text-muted-foreground before:bg-border after:bg-border flex items-center gap-3 text-sm before:h-px before:flex-1 after:h-px after:flex-1">
      or
    </div>
  );
}
