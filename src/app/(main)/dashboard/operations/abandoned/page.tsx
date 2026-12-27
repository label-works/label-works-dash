import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Abandoned · Label Works" };

export default async function Page() {
  await requireUser();
  return <PagePlaceholder section="Operations" title="Abandoned" />;
}
