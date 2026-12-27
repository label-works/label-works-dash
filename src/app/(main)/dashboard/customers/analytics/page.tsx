import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";
import { requireAdmin } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Analytics · Label Works" };

export default async function Page() {
  await requireAdmin();
  return <PagePlaceholder section="Customers" title="Analytics" />;
}
