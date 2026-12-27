import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import { ThemeSwitcher } from "@/app/(main)/dashboard/_components/header/theme-switcher";
import { getSessionUser } from "@/server/auth/session";
import { isAdminConfigured } from "@/server/firebase-admin";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getSessionUser();
  // The dev preview user must still be able to open these pages.
  if (user && isAdminConfigured) redirect("/dashboard/default");

  return (
    <div className="bg-background relative min-h-dvh">
      <div className="absolute top-3 right-3 z-10">
        <ThemeSwitcher />
      </div>
      {children}
    </div>
  );
}
