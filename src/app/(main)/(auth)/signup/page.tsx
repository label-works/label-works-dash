import Link from "next/link";

import { Check } from "lucide-react";
import type { Metadata } from "next";

import { AppLogo } from "@/components/app-logo";
import { APP_CONFIG } from "@/config/app-config";

import { GoogleButton, OrDivider } from "../_components/google-button";
import { SignupForm } from "../_components/signup-form";

export const metadata: Metadata = { title: "Create account · Label Works" };

const FEATURES = [
  "Publish to Facebook and Instagram",
  "Orders, products and shipments in one place",
  "Delivery with your own private riders",
];

export default function Page() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[2fr_3fr]">
      <aside className="bg-primary text-primary-foreground hidden flex-col gap-8 p-10 lg:flex">
        <div className="flex items-center gap-2 font-semibold">
          <AppLogo className="size-7" />
          {APP_CONFIG.name}
        </div>
        <div className="my-auto max-w-sm space-y-6">
          <h2 className="text-4xl font-semibold tracking-tight">Create your free account</h2>
          <ul className="space-y-3 text-sm">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <Check className="size-4 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex flex-col items-center justify-center px-4 py-14">
        <p className="text-muted-foreground absolute top-5 right-16 text-sm">
          Already have an account?{" "}
          <Link href="/login" className="text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
        <main className="flex w-full max-w-sm flex-col gap-4">
          <h1 className="text-2xl font-medium tracking-tight">Sign up for {APP_CONFIG.name}</h1>
          <GoogleButton />
          <OrDivider />
          <SignupForm />
        </main>
      </div>
    </div>
  );
}
