import { redirect } from "next/navigation";

import { getAdminUser } from "@/server/auth/session";
import { type Customer, listCustomers } from "@/server/customers";
import { isAdminConfigured } from "@/server/firebase-admin";

import { CustomerTable } from "./customer-table";

export async function CustomerScreen({
  title,
  empty,
  filter,
}: {
  title: string;
  empty: string;
  filter?: (customer: Customer) => boolean;
}) {
  if (!(await getAdminUser())) redirect("/dashboard/default");
  const all = isAdminConfigured ? await listCustomers() : [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
      <CustomerTable customers={filter ? all.filter(filter) : all} empty={empty} />
    </div>
  );
}
