import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Lightweight optimistic route protection in Next.js 16 Proxy.
 * Only inspects the session cookie (no database call here).
 * Real session & role verification (ADMIN / IDOR) is enforced in
 * Server Components, Server Actions, and Route Handlers via lib/auth-helpers.ts.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/orders/:path*", "/checkout/:path*"],
};
