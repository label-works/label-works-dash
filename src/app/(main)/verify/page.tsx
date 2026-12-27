import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { AppLogo } from "@/components/app-logo";
import { Card, CardContent } from "@/components/ui/card";
import { DEV_OTP } from "@/lib/dev-otp";
import { getSessionUser } from "@/server/auth/session";

import { OtpForm, PhoneForm, SignOutButton } from "./verify-forms";

export const metadata: Metadata = { title: "Verify account · Label Works" };

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.status === "verified") redirect("/dashboard/default");

  const closed = user.status === "rejected" || user.status === "suspended";
  const needsPhone = !closed && !user.phone;

  const showOtp = !closed && !needsPhone && (user.status === "approved" || DEV_OTP !== null);

  let title = "Request under review";
  let text = `We will send a 6-digit code to +${user.phone} on WhatsApp once your request is approved.`;
  if (closed) {
    title = "Account not active";
    text = "Please contact us if you think this is a mistake.";
  } else if (needsPhone) {
    title = "One more step";
    text = "Add your WhatsApp number so we can send your verification code.";
  } else if (user.status === "approved") {
    title = "Enter your code";
    text = `We sent a 6-digit code to +${user.phone} on WhatsApp.`;
  }

  return (
    <main className="bg-muted/30 flex min-h-dvh flex-col items-center justify-center gap-4 px-4">
      <AppLogo className="size-10" />
      <div className="max-w-sm space-y-1 text-center">
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{text}</p>
      </div>
      {(needsPhone || showOtp) && (
        <Card className="w-full max-w-sm">
          <CardContent>{needsPhone ? <PhoneForm /> : <OtpForm />}</CardContent>
        </Card>
      )}
      {DEV_OTP && showOtp && <p className="text-muted-foreground text-xs">Development code: {DEV_OTP}</p>}
      <SignOutButton />
    </main>
  );
}
