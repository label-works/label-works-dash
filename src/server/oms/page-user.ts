import "server-only";

import { redirect } from "next/navigation";

import { getActiveUser } from "@/server/auth/session";
import { isAdminConfigured } from "@/server/firebase-admin";

/** Guard for OMS pages: a verified account and a configured database. */
export async function requireStoreUser() {
  const user = await getActiveUser();
  if (!user || !isAdminConfigured) redirect("/login");
  return user;
}
