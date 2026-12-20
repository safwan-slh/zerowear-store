import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type Session } from "@/lib/auth";

export class AuthError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: 401 | 403) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}

/**
 * Reads the current Better Auth session on the server.
 * Returns null if unauthenticated.
 */
export async function getSession(): Promise<Session | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}

/**
 * Use in Server Components / Layouts to require an authenticated user.
 * Redirects to /login if not signed in.
 */
export async function requireAuth(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Use in Server Components / Layouts under /admin to require ADMIN role.
 * Redirects to /login if unauthenticated, or / if not an ADMIN.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await requireAuth();
  if (session.user.role !== "ADMIN") {
    redirect("/");
  }
  return session;
}

/**
 * Use in Server Actions & Route Handlers to assert authentication.
 * Throws AuthError(401) if not signed in.
 */
export async function assertAuth(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Unauthorized", 401);
  }
  return session;
}

/**
 * Use in Admin Server Actions & Route Handlers to assert ADMIN role.
 * Throws AuthError(401) if unauthenticated or AuthError(403) if not ADMIN.
 */
export async function assertAdmin(): Promise<Session> {
  const session = await assertAuth();
  if (session.user.role !== "ADMIN") {
    throw new AuthError("Forbidden: Admin access required", 403);
  }
  return session;
}
