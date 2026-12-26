import "server-only";

import { createHmac } from "node:crypto";

const VERSION = process.env.META_GRAPH_VERSION || "v27.0";
export const GRAPH_VERSION = VERSION;

export const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
];

export const isMetaConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);

export const redirectUri = () => new URL("/api/meta/callback", process.env.NEXT_PUBLIC_APP_URL).toString();

export async function graph<T>(path: string, params: Record<string, string>, method: "GET" | "POST" = "GET") {
  const search = new URLSearchParams(params);
  if (params.access_token) {
    const proof = createHmac("sha256", process.env.META_APP_SECRET ?? "").update(params.access_token);
    search.set("appsecret_proof", proof.digest("hex"));
  }
  const url = `https://graph.facebook.com/${VERSION}/${path}`;
  const response = await fetch(method === "GET" ? `${url}?${search}` : url, {
    method,
    body: method === "POST" ? search : undefined,
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body || body.error) {
    throw new Error(body?.error?.error_user_msg ?? body?.error?.message ?? `Meta request failed (${response.status})`);
  }
  return body as T;
}
