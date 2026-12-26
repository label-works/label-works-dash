import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Analytics · Label Works" };

export default function Page() {
  return <PagePlaceholder section="Customers" title="Analytics" />;
}
