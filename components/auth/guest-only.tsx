import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-helpers";

/**
 * Server Component wrapper for /login and /register.
 * Redirects already-authenticated users to "/" before rendering auth forms.
 * Must be placed inside a <Suspense> boundary when cacheComponents is enabled.
 */
export async function GuestOnly({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session) {
    redirect("/");
  }

  return <>{children}</>;
}

export function AuthCardSkeleton() {
  return (
    <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 shadow-sm">
      <div className="space-y-2">
        <div className="h-6 w-36 animate-pulse rounded bg-muted" />
        <div className="h-4 w-56 animate-pulse rounded bg-muted" />
      </div>
      <div className="space-y-3 pt-2">
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}
