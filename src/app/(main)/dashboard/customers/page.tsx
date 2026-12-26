import type { Metadata } from "next";

import { CustomerScreen } from "@/app/(main)/dashboard/customers/_components/customer-screen";

export const metadata: Metadata = { title: "All Customers · Label Works" };

export default function Page() {
  return <CustomerScreen title="All Customers" empty="No customers yet." />;
}
