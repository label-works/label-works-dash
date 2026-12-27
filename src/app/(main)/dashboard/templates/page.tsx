import type { Metadata } from "next";

import { requireUser } from "@/server/auth/guard";

import { TemplateList } from "./_components/template-list";

export const metadata: Metadata = { title: "Templates · Label Works" };

export default async function Page() {
  await requireUser();
  return <TemplateList />;
}
