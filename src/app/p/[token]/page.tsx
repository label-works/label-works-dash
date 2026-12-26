import { headers } from "next/headers";
import { notFound } from "next/navigation";

import type { Metadata } from "next";
import QRCode from "qrcode";

import { getSharedPicklist } from "@/server/oms/picklists";

import { PrintPicklist } from "./print-button";
import { PicklistSheet } from "./sheet";

export const metadata: Metadata = { title: "Picklist · Label Works", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await getSharedPicklist(token);
  if (!shared) notFound();

  // Prefer the configured address; fall back to the one this page was opened on.
  const base = process.env.NEXT_PUBLIC_APP_URL || `http://${(await headers()).get("host")}`;
  const qr = await QRCode.toDataURL(new URL(`/p/${token}`, base).toString(), { margin: 1, width: 224 });

  return <PicklistSheet {...shared} qr={qr} actions={<PrintPicklist token={token} />} />;
}
