import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CreditCard, XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "ยกเลิกการชำระเงิน | ZEROWEAR",
};

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <XCircle className="size-6 text-amber-600 dark:text-amber-400" />
            <CardTitle className="text-xl">ยกเลิกการชำระเงิน</CardTitle>
          </div>
          <CardDescription>
            ยังไม่มีการตัดยอดเงิน และสินค้าทั้งหมดในตะกร้าของคุณยังคงอยู่ครบ
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            คุณสามารถกลับไปตรวจสอบตะกร้าสินค้าหรือลองชำระเงินใหม่อีกครั้งได้ทุกเมื่อ
          </p>
        </CardContent>

        <CardFooter className="flex flex-wrap gap-3">
          <Link
            href="/checkout"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            <CreditCard className="size-4" />
            <span>ลองชำระเงินอีกครั้ง</span>
          </Link>
          <Link
            href="/cart"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <ArrowLeft className="size-4" />
            <span>กลับไปที่ตะกร้า</span>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
