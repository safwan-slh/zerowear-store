import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Package, ShieldCheck, UserCheck } from "lucide-react";
import { getSession } from "@/lib/auth-helpers";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

async function SessionStatusCard() {
  const session = await getSession();

  if (!session) {
    return (
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">สถานะการเข้าสู่ระบบ</CardTitle>
            <Badge variant="outline">GUEST</Badge>
          </div>
          <CardDescription>
            คุณกำลังใช้งานในฐานะผู้เยี่ยมชม เข้าสู่ระบบหรือสมัครสมาชิกเพื่อทดสอบสิทธิ์การเข้าถึง
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            เข้าสู่ระบบ
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/register"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            สมัครสมาชิกใหม่
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isAdmin = session.user.role === "ADMIN";

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCheck className="size-4 text-primary" />
            <span>ยินดีต้อนรับ, {session.user.name}</span>
          </CardTitle>
          <Badge variant={isAdmin ? "default" : "secondary"}>
            {session.user.role ?? "CUSTOMER"}
          </Badge>
        </div>
        <CardDescription>{session.user.email}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Link
          href="/orders"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <Package className="size-4" />
          <span>คำสั่งซื้อของฉัน (/orders)</span>
        </Link>

        {isAdmin ? (
          <Link
            href="/admin"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            <ShieldCheck className="size-4" />
            <span>เข้าสู่หน้า Admin (/admin)</span>
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}

function SessionStatusSkeleton() {
  return (
    <div className="h-36 w-full max-w-xl animate-pulse rounded-xl border bg-muted/40" />
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-4 py-16 sm:px-6">
      <section className="flex max-w-2xl flex-col items-center gap-4 text-center">
        <Badge variant="secondary" className="tracking-wider uppercase">
          ZEROWEAR Essentials
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Minimalist Apparel, Built for Everyday.
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          ระบบ Authentication และ Global Layout พร้อมใช้งานแล้ว —
          หน้ารายการสินค้า (Storefront), การค้นหา และตัวกรองจะถูกเพิ่มใน Phase 3
        </p>
      </section>

      <Suspense fallback={<SessionStatusSkeleton />}>
        <SessionStatusCard />
      </Suspense>
    </div>
  );
}
