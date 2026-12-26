import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Abandoned · Label Works" };

export default function Page() {
  return <PagePlaceholder section="Operations" title="Abandoned" />;
}
