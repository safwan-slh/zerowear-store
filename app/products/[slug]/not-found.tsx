import Link from "next/link";
import { ArrowLeft, PackageX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center sm:px-6">
      <PackageX className="size-12 text-muted-foreground" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          ไม่พบสินค้าที่คุณต้องการ
        </h1>
        <p className="text-sm text-muted-foreground">
          สินค้านี้อาจถูกปิดการขายหรือลิงก์ไม่ถูกต้อง
        </p>
      </div>
      <Link
        href="/"
        className={cn(buttonVariants({ variant: "default" }), "mt-2")}
      >
        <ArrowLeft className="size-4" />
        <span>กลับไปหน้าร้าน</span>
      </Link>
    </div>
  );
}
