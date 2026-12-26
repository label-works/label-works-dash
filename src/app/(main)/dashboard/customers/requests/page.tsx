import type { Metadata } from "next";

import { CustomerScreen } from "@/app/(main)/dashboard/customers/_components/customer-screen";

export const metadata: Metadata = { title: "Signup Requests · Label Works" };

export default function Page() {
  return (
    <CustomerScreen
      title="Signup Requests"
      empty="No open requests."
      filter={(customer) => customer.status === "pending" || customer.status === "approved"}
    />
  );
}
