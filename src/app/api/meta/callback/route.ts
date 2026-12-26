import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getActiveUser } from "@/server/auth/session";
import { connectPages } from "@/server/meta/accounts";
import { redirectUri } from "@/server/meta/graph";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const done = (status: string) =>
    NextResponse.redirect(new URL(`/dashboard/social?meta=${status}`, process.env.NEXT_PUBLIC_APP_URL));

  const cookieStore = await cookies();
  const expected = cookieStore.get("meta_oauth_state")?.value;
  cookieStore.delete({ name: "meta_oauth_state", path: "/api/meta" });

  const user = await getActiveUser();
  const code = params.get("code");
  if (!user || !code || !expected || params.get("state") !== expected) return done("failed");

  try {
    const count = await connectPages(user.uid, code, redirectUri());
    return done(count ? "connected" : "no-pages");
  } catch (error) {
    console.error("Meta connect failed", error);
    return done("failed");
  }
}
