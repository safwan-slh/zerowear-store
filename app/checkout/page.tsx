import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-helpers";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "ชำระเงิน | ZEROWEAR",
  description: "กรอกที่อยู่จัดส่งและชำระเงินอย่างปลอดภัยผ่าน Stripe",
};

async function CheckoutGate() {
  const session = await requireAuth();

  return (
    <CheckoutForm
      defaultRecipientName={session.user.name}
      userEmail={session.user.email}
    />
  );
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-1 border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          ชำระเงิน (Checkout)
        </h1>
        <p className="text-sm text-muted-foreground">
          กรอกที่อยู่จัดส่งและตรวจสอบรายการสินค้าก่อนไปยังหน้าชำระเงิน Stripe
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <Skeleton className="h-[460px] rounded-xl lg:col-span-7" />
            <Skeleton className="h-[360px] rounded-xl lg:col-span-5" />
          </div>
        }
      >
        <CheckoutGate />
      </Suspense>
    </div>
  );
}
