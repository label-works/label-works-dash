import { type NextRequest, NextResponse } from "next/server";

/** Everything not listed here needs a session cookie. Pages still verify the cookie themselves. */
const PUBLIC = [/^\/$/, /^\/login$/, /^\/signup$/, /^\/forgot-password$/, /^\/unauthorized$/, /^\/p\//, /^\/api\//];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // The UI preview without Firebase keys, in development only.
  if (process.env.NODE_ENV === "development" && !process.env.FIREBASE_PROJECT_ID) return NextResponse.next();
  if (PUBLIC.some((path) => path.test(pathname)) || request.cookies.has("session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // Skip Next's own files and anything with a file extension.
  matcher: ["/((?!_next/|.*\\.[\\w]+$).*)"],
};
