import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth-helpers";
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

export const metadata: Metadata = {
  title: "Admin Dashboard | ZEROWEAR",
};

async function AdminContent() {
  const session = await requireAdmin();

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="size-5" />
            <span>Admin Dashboard</span>
          </CardTitle>
          <Badge variant="default">ADMIN VERIFIED</Badge>
        </div>
        <CardDescription>
          ผู้ดูแลระบบ: {session.user.name} ({session.user.email})
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          หน้านี้ป้องกันสิทธิ์ด้วย{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
            requireAdmin()
          </code>{" "}
          เรียบร้อยแล้ว (เฉพาะผู้ใช้ที่มี role เป็น ADMIN เท่านั้นที่เข้าถึงได้)
          — ระบบสรุปยอดขาย, CRUD หมวดหมู่/สินค้า และจัดการออเดอร์จะพัฒนาใน{" "}
          <strong>Phase 7</strong>
        </p>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
          <ArrowLeft className="size-4" />
          <span>กลับไปหน้าร้าน</span>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="h-44 w-full max-w-2xl animate-pulse rounded-xl border bg-muted/40" />
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
