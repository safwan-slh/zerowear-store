import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  XCircle,
} from "lucide-react";
import { OrderStatus } from "@/lib/generated/prisma/client";
import { requireAuth } from "@/lib/auth-helpers";
import { formatPrice } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { syncPendingOrderWithStripe } from "@/lib/services/order-fulfillment";
import {
  ClearCartOnSuccess,
  RefreshOrderStatusButton,
} from "@/components/checkout/clear-cart-on-success";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "ผลการชำระเงิน | ZEROWEAR",
};

type SuccessSearchParams = Promise<{ session_id?: string | string[] }>;

function getStatusMeta(status: OrderStatus) {
  switch (status) {
    case OrderStatus.PAID:
      return {
        label: "ชำระเงินสำเร็จ (PAID)",
        variant: "default" as const,
        icon: CheckCircle2,
        iconClass: "text-emerald-600 dark:text-emerald-400",
        heading: "ขอบคุณสำหรับการสั่งซื้อ!",
        description:
          "ระบบได้รับยอดชำระเงินและตัดสต็อกสินค้าเรียบร้อยแล้ว คุณสามารถติดตามสถานะได้ที่หน้าคำสั่งซื้อของฉัน",
      };
    case OrderStatus.SHIPPED:
      return {
        label: "จัดส่งแล้ว (SHIPPED)",
        variant: "default" as const,
        icon: CheckCircle2,
        iconClass: "text-emerald-600 dark:text-emerald-400",
        heading: "คำสั่งซื้อจัดส่งเรียบร้อยแล้ว",
        description: "คำสั่งซื้อของคุณถูกจัดส่งแล้ว",
      };
    case OrderStatus.CANCELLED:
      return {
        label: "ยกเลิก (CANCELLED)",
        variant: "destructive" as const,
        icon: XCircle,
        iconClass: "text-destructive",
        heading: "คำสั่งซื้อถูกยกเลิก",
        description:
          "คำสั่งซื้อนี้ถูกยกเลิก (เช่น สต็อกสินค้าไม่เพียงพอขณะตัดสต็อก) กรุณาติดต่อร้านค้าหากมีการตัดยอด",
      };
    case OrderStatus.PENDING:
    default:
      return {
        label: "รอยืนยันจาก Webhook (PENDING)",
        variant: "secondary" as const,
        icon: Clock,
        iconClass: "text-amber-600 dark:text-amber-400",
        heading: "ได้รับคำสั่งซื้อแล้ว กำลังยืนยันการชำระเงิน...",
        description:
          "ระบบกำลังรอรับ Webhook ยืนยันจาก Stripe (ใช้เวลาไม่กี่วินาที) กดรีเฟรชเพื่อดูสถานะล่าสุด",
      };
  }
}

async function CheckoutSuccessContent({
  searchParams,
}: {
  searchParams: SuccessSearchParams;
}) {
  const session = await requireAuth();
  const params = await searchParams;
  const sessionId = Array.isArray(params.session_id)
    ? params.session_id[0]
    : params.session_id;

  if (!sessionId) {
    return (
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>ไม่พบข้อมูลการชำระเงิน</CardTitle>
          <CardDescription>
            ลิงก์ไม่ถูกต้องหรือไม่มีรหัส Stripe Session
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex gap-3">
          <Link href="/" className={cn(buttonVariants({ variant: "default" }))}>
            กลับไปหน้าร้าน
          </Link>
          <Link
            href="/orders"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            ดูคำสั่งซื้อของฉัน
          </Link>
        </CardFooter>
      </Card>
    );
  }

  // IDOR Protection: only load orders belonging to the authenticated user
  let order = await prisma.order.findFirst({
    where: {
      stripeSessionId: sessionId,
      userId: session.user.id,
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    return (
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>ไม่พบคำสั่งซื้อนี้ในบัญชีของคุณ</CardTitle>
          <CardDescription>
            คุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้ หรือรหัสอ้างอิงไม่ถูกต้อง
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex gap-3">
          <Link href="/" className={cn(buttonVariants({ variant: "default" }))}>
            กลับไปหน้าร้าน
          </Link>
        </CardFooter>
      </Card>
    );
  }

  // Fallback sync if webhook hasn't arrived yet (idempotent & server-verified)
  if (order.status === OrderStatus.PENDING && order.stripeSessionId) {
    const synced = await syncPendingOrderWithStripe({
      orderId: order.id,
      stripeSessionId: order.stripeSessionId,
    });
    if (synced) {
      const refreshed = await prisma.order.findFirst({
        where: { id: order.id, userId: session.user.id },
        include: {
          items: {
            include: {
              product: {
                select: {
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      });
      if (refreshed) {
        order = refreshed;
      }
    }
  }

  const meta = getStatusMeta(order.status);
  const StatusIcon = meta.icon;

  return (
    <>
      <ClearCartOnSuccess />

      <Card className="w-full max-w-2xl">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <StatusIcon className={cn("size-6 shrink-0", meta.iconClass)} />
              <CardTitle className="text-xl">{meta.heading}</CardTitle>
            </div>
            <Badge variant={meta.variant}>{meta.label}</Badge>
          </div>
          <CardDescription>{meta.description}</CardDescription>

          {order.status === OrderStatus.PENDING ? (
            <div>
              <RefreshOrderStatusButton />
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">หมายเลขคำสั่งซื้อ</p>
              <p className="font-mono text-xs font-semibold break-all">
                {order.id}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">ยอดชำระสุทธิ</p>
              <p className="text-base font-bold tabular-nums">
                {formatPrice(Number(order.totalAmount))}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">ที่อยู่จัดส่ง</p>
              <p className="mt-0.5 whitespace-pre-line text-sm">
                {order.shippingAddress}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold">รายการสินค้า</h2>
            <div className="divide-y rounded-lg border">
              {order.items.map((item) => {
                const unitPrice = Number(item.priceAtPurchase);
                const lineTotal =
                  (Math.round(unitPrice * 100) * item.quantity) / 100;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(unitPrice)} × {item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatPrice(lineTotal)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />
        </CardContent>

        <CardFooter className="flex flex-wrap gap-3">
          <Link
            href={`/orders/${order.id}`}
            className={cn(buttonVariants({ variant: "default" }))}
          >
            <Package className="size-4" />
            <span>ดูรายละเอียดคำสั่งซื้อนี้</span>
          </Link>
          <Link
            href="/orders"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <span>ประวัติคำสั่งซื้อทั้งหมด</span>
          </Link>
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
            <span>เลือกซื้อสินค้าต่อ</span>
            <ArrowRight className="size-4" />
          </Link>
        </CardFooter>
      </Card>
    </>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: SuccessSearchParams;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-2xl rounded-xl" />}>
        <CheckoutSuccessContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
