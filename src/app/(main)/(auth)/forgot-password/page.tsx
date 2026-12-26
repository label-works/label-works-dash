import Link from "next/link";

import type { Metadata } from "next";

import { AuthShell } from "../_components/auth-shell";
import { ResetForm } from "../_components/reset-form";

export const metadata: Metadata = { title: "Reset password · Label Works" };

export default function Page() {
  return (
    <AuthShell
      title="Reset your password"
      footer={
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <ResetForm />
    </AuthShell>
  );
}
