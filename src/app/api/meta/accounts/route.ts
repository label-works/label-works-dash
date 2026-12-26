import { getActiveUser } from "@/server/auth/session";
import { isAdminConfigured } from "@/server/firebase-admin";
import { listPages } from "@/server/meta/accounts";

export async function GET() {
  const user = await getActiveUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (!isAdminConfigured) return Response.json({ pages: [] });
  return Response.json({ pages: await listPages(user.uid) });
}
