"use client";

import { type ComponentProps, type ReactNode, useActionState, useEffect, useTransition } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export type ActionResult = { error?: string; ok?: string } | null;

function report(result: ActionResult) {
  if (result?.error) toast.error(result.error);
  if (result?.ok) toast.success(result.ok);
}

export function ActionForm({
  action,
  submit,
  children,
  className = "flex flex-col gap-4",
  onSuccess,
  keepValues,
}: {
  onSuccess?: () => void;
  /** Stop React clearing the fields after submit, so a rejected long form is not lost. */
  keepValues?: boolean;
  action: (state: ActionResult, form: FormData) => Promise<ActionResult>;
  submit: string;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, busy] = useActionState(action, null);
  useEffect(() => {
    report(state);
    if (state && !state.error) onSuccess?.();
    // onSuccess is left out on purpose: run once per result.
  }, [state]);
  return (
    <form action={formAction} className={className} onReset={keepValues ? (e) => e.preventDefault() : undefined}>
      {children}
      <Button type="submit" disabled={busy} className="self-start">
        {busy ? "Please wait…" : submit}
      </Button>
    </form>
  );
}

export function ActionButton({
  action,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "action" | "onClick"> & { action: () => Promise<ActionResult> }) {
  const [busy, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="secondary"
      {...props}
      disabled={busy}
      onClick={() => start(async () => report(await action()))}
    >
      {children}
    </Button>
  );
}
