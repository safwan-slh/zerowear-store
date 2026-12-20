import Link from "next/link";
import { ArrowLeft, PackageX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function OrderNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center sm:px-6">
      <PackageX className="size-12 text-muted-foreground" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">ไม่พบคำสั่งซื้อ</h1>
        <p className="text-sm text-muted-foreground">
          ไม่พบคำสั่งซื้อที่คุณระบุ หรือคุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้
        </p>
      </div>
      <Link
        href="/orders"
        className={cn(buttonVariants({ variant: "default" }), "mt-2")}
      >
        <ArrowLeft className="size-4" />
        <span>กลับไปประวัติการสั่งซื้อ</span>
      </Link>
    </div>
  );
}
