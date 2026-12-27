import "server-only";

import { redirect } from "next/navigation";

import { getActiveUser } from "./session";

/** For pages: layouts do not run again on client navigation, so each page checks too. */
export async function requireUser() {
  const user = await getActiveUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard/default");
  return user;
}
