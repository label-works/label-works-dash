import type { Metadata } from "next";

import { PageHeader } from "@/components/oms/ui";
import { requireStoreUser } from "@/server/oms/page-user";

import { BulkForm } from "./bulk-form";

export const metadata: Metadata = { title: "Bulk Orders · Label Works" };

export default async function Page() {
  await requireStoreUser();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader
        title="Bulk Orders"
        description="Create many orders at once. Nothing is created if any row has a mistake."
      />
      <BulkForm />
    </div>
  );
}
