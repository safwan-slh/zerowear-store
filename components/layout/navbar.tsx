"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { cn } from "@/lib/utils";

function NavbarLinks() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const isAuthenticated = Boolean(session);
  const isAdmin = session?.user.role === "ADMIN";

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-1 md:flex"
    >
      <Link
        href="/"
        className={cn(
          "rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
          pathname === "/"
            ? "bg-muted text-foreground"
            : "text-muted-foreground"
        )}
      >
        หน้าร้าน
      </Link>

      {isAuthenticated ? (
        <Link
          href="/orders"
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
            pathname.startsWith("/orders")
              ? "bg-muted text-foreground"
              : "text-muted-foreground"
          )}
        >
          คำสั่งซื้อของฉัน
        </Link>
      ) : null}

      {isAdmin ? (
        <Link
          href="/admin"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
            pathname.startsWith("/admin")
              ? "bg-muted text-foreground"
              : "text-muted-foreground"
          )}
        >
          <ShieldCheck className="size-3.5" />
          <span>Admin</span>
        </Link>
      ) : null}
    </nav>
  );
}

function NavbarLinksFallback() {
  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-1 md:flex"
    >
      <Link
        href="/"
        className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        หน้าร้าน
      </Link>
    </nav>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-[0.2em] text-foreground transition-opacity hover:opacity-80"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-xs font-black tracking-normal text-primary-foreground">
              0W
            </span>
            <span>ZEROWEAR</span>
          </Link>

          <Suspense fallback={<NavbarLinksFallback />}>
            <NavbarLinks />
          </Suspense>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative"
            aria-label="ตะกร้าสินค้า (พร้อมใช้งานใน Phase 4)"
            title="ตะกร้าสินค้า (พร้อมใช้งานใน Phase 4)"
          >
            <ShoppingBag className="size-4" />
            <span className="absolute -top-0.5 -right-0.5 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              0
            </span>
          </Button>

          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
