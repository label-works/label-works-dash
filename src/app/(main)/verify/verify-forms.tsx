"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { logout } from "@/lib/firebase/session";

import { savePhone, submitOtp } from "./actions";

export function PhoneForm() {
  const [error, action, busy] = useActionState(savePhone, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field className="gap-1.5">
        <FieldLabel htmlFor="phone">WhatsApp number</FieldLabel>
        <Input id="phone" name="phone" type="tel" placeholder="03001234567" autoComplete="tel" required />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <Button type="submit" disabled={busy}>
        Submit request
      </Button>
    </form>
  );
}

export function OtpForm() {
  const [error, action, busy] = useActionState(submitOtp, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field className="gap-1.5">
        <FieldLabel htmlFor="otp">Verification code</FieldLabel>
        <Input
          id="otp"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="text-center font-mono text-lg tracking-[0.5em]"
          required
        />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? "Checking…" : "Verify account"}
      </Button>
    </form>
  );
}

export function SignOutButton() {
  return (
    <Button variant="link" onClick={() => logout()}>
      Sign out
    </Button>
  );
}
