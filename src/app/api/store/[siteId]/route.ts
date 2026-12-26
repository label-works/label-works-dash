import { isAdminConfigured } from "@/server/firebase-admin";
import { getPublicStore } from "@/server/site";

/** Public, read only. The website calls this from its server. */
export async function GET(_: Request, { params }: { params: Promise<{ siteId: string }> }) {
  if (!isAdminConfigured) return Response.json({ error: "Not configured." }, { status: 503 });
  const store = await getPublicStore((await params).siteId);
  if (!store) return Response.json({ error: "Store not found or not published." }, { status: 404 });
  return Response.json(store, { headers: { "Cache-Control": "public, max-age=30" } });
}
