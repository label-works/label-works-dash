import type { Metadata } from "next";

import { listConnections } from "@/server/oms/integrations";
import { requireStoreUser } from "@/server/oms/page-user";

import { IntegrationManager } from "./integration-manager";

export const metadata: Metadata = { title: "Integrations · Label Works" };

export default async function Page() {
  const connections = await listConnections((await requireStoreUser()).uid);
  return <IntegrationManager connections={connections} />;
}
