import type { ReactNode } from "react";

import Link from "next/link";

import { AppLogo } from "@/components/app-logo";
import { APP_CONFIG } from "@/config/app-config";

/** Narrow centred column, used by sign in and password reset. */
export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 pt-12">
      <Link href="/login" aria-label={APP_CONFIG.name}>
        <AppLogo className="size-12" />
      </Link>
      <h1 className="mt-6 mb-4 text-center text-2xl font-light tracking-tight">{title}</h1>
      <main className="flex w-full max-w-[340px] flex-col gap-4">
        <div className="bg-card flex flex-col gap-4 rounded-md border p-4">{children}</div>
        <p className="rounded-md border p-4 text-center text-sm">{footer}</p>
      </main>
      <footer className="text-muted-foreground mt-auto py-6 text-xs">{APP_CONFIG.copyright}</footer>
    </div>
  );
}
