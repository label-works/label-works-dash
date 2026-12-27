import { notFound } from "next/navigation";

import type { Metadata } from "next";

import { CANVAS_ENABLED } from "@/config/features";
import { requireUser } from "@/server/auth/guard";

import { Editor } from "./_components/editor";

export const metadata: Metadata = { title: "Canvas · Label Works" };

export default async function Page({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  await requireUser();
  if (!CANVAS_ENABLED) notFound();
  const { template } = await searchParams;
  return <Editor key={template ?? "new"} templateId={template} />;
}
