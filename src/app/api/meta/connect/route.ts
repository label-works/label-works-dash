import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getActiveUser } from "@/server/auth/session";
import { isAdminConfigured } from "@/server/firebase-admin";
import { GRAPH_VERSION, isMetaConfigured, META_SCOPES, redirectUri } from "@/server/meta/graph";

export async function GET(request: Request) {
  if (!(await getActiveUser())) return NextResponse.redirect(new URL("/login", request.url));
  if (!isAdminConfigured || !isMetaConfigured || !process.env.NEXT_PUBLIC_APP_URL) {
    return NextResponse.redirect(new URL("/dashboard/social?meta=not-configured", request.url));
  }

  const state = crypto.randomUUID();
  (await cookies()).set("meta_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/meta",
    maxAge: 600,
  });

  const url = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  url.search = new URLSearchParams({
    client_id: process.env.META_APP_ID ?? "",
    redirect_uri: redirectUri(),
    state,
    scope: META_SCOPES.join(","),
    response_type: "code",
  }).toString();
  return NextResponse.redirect(url);
}
