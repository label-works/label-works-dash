import Link from "next/link";

import type { Metadata } from "next";

import { AuthShell } from "../_components/auth-shell";
import { GoogleButton, OrDivider } from "../_components/google-button";
import { LoginForm } from "../_components/login-form";

export const metadata: Metadata = { title: "Sign in · Label Works" };

export default function Page() {
  return (
    <AuthShell
      title="Sign in to Label Works"
      footer={
        <>
          New to Label Works?{" "}
          <Link href="/signup" className="text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
      <OrDivider />
      <GoogleButton />
    </AuthShell>
  );
}
