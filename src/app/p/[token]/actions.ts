"use server";

import { recordPrint } from "@/server/oms/picklists";

/** Public on purpose: it only stamps the print time, and needs the secret link token. */
export async function printed(token: string) {
  await recordPrint(token);
}
