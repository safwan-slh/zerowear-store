import type { Metadata } from "next";
import { CartPageContent } from "@/components/cart/cart-page-content";

export const metadata: Metadata = {
  title: "ตะกร้าสินค้า | ZEROWEAR",
  description: "ตรวจสอบรายการสินค้าและจัดการจำนวนในตะกร้าของคุณ",
};

export default function CartPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-1 border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          ตะกร้าสินค้า
        </h1>
        <p className="text-sm text-muted-foreground">
          ปรับจำนวนสินค้า ลบรายการ และตรวจสอบยอดรวมก่อนเข้าสู่ขั้นตอนชำระเงิน
        </p>
      </div>

      <CartPageContent />
    </div>
  );
}
