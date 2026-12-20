import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, Package, ShoppingBag } from "lucide-react";
import { OrderStatus } from "@/lib/generated/prisma/client";
import { requireAuth } from "@/lib/auth-helpers";
import { formatDateTime, formatPrice } from "@/lib/format";
import {
  getCustomerOrders,
  parseOrderStatusFilter,
} from "@/lib/queries/orders";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PendingOrderActions } from "@/components/orders/pending-order-actions";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "ประวัติการสั่งซื้อ | ZEROWEAR",
  description: "ดูรายการและสถานะคำสั่งซื้อทั้งหมดของคุณ",
};

type OrdersSearchParams = Promise<{ status?: string | string[] }>;

const STATUS_TABS: {
  value: OrderStatus | "ALL";
  label: string;
  href: string;
}[] = [
  { value: "ALL", label: "ทั้งหมด", href: "/orders" },
  { value: OrderStatus.PAID, label: "ชำระเงินแล้ว", href: "/orders?status=PAID" },
  {
    value: OrderStatus.SHIPPED,
    label: "จัดส่งแล้ว",
    href: "/orders?status=SHIPPED",
  },
  {
    value: OrderStatus.PENDING,
    label: "รอชำระเงิน",
    href: "/orders?status=PENDING",
  },
  {
    value: OrderStatus.CANCELLED,
    label: "ยกเลิก",
    href: "/orders?status=CANCELLED",
  },
];

async function CustomerOrdersList({
  searchParams,
}: {
  searchParams: OrdersSearchParams;
}) {
  const session = await requireAuth();
  const params = await searchParams;
  const statusFilter = parseOrderStatusFilter(params.status);

  const { orders, counts } = await getCustomerOrders(
    session.user.id,
    statusFilter
  );

  return (
    <div className="space-y-6">
      {/* Status Filter Pills */}
      <nav
        aria-label="กรองตามสถานะคำสั่งซื้อ"
        className="flex flex-wrap items-center gap-2"
      >
        {STATUS_TABS.map((tab) => {
          const isActive =
            tab.value === "ALL" ? !statusFilter : statusFilter === tab.value;
          const count =
            tab.value === "ALL" ? counts.all : counts[tab.value];

          return (
            <Link
              key={tab.value}
              href={tab.href}
              className={cn(
                buttonVariants({
                  variant: isActive ? "default" : "outline",
                  size: "sm",
                }),
                "rounded-full"
              )}
            >
              {tab.label} ({count})
            </Link>
          );
        })}
      </nav>

      {/* Orders List or Empty State */}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-muted/20 px-6 py-20 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted">
            <Package className="size-6 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              {statusFilter
                ? "ไม่มีคำสั่งซื้อในสถานะนี้"
                : "คุณยังไม่มีประวัติการสั่งซื้อ"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {statusFilter
                ? "ลองเลือกดูสถานะอื่นหรือแสดงคำสั่งซื้อทั้งหมด"
                : "เลือกชมสินค้าที่หน้าร้านและสั่งซื้อรายการแรกของคุณได้เลย"}
            </p>
          </div>
          {statusFilter ? (
            <Link
              href="/orders"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-1"
              )}
            >
              ดูคำสั่งซื้อทั้งหมด
            </Link>
          ) : (
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "mt-1"
              )}
            >
              <ShoppingBag className="size-4" />
              <span>ไปเลือกซื้อสินค้า</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const previewItems = order.items.slice(0, 3);
            const remainingCount = order.items.length - previewItems.length;

            return (
              <Card key={order.id} className="overflow-hidden">
                <CardHeader className="flex flex-col gap-3 bg-muted/25 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="size-3.5" />
                      <span>สั่งซื้อเมื่อ {formatDateTime(order.createdAt)}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">
                      ยอดรวมสุทธิ ({order.itemCount} ชิ้น)
                    </p>
                    <p className="text-lg font-bold tabular-nums">
                      {formatPrice(order.totalAmount)}
                    </p>
                  </div>
                </CardHeader>

                <Separator />

                <CardContent className="divide-y py-0">
                  {previewItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3.5 py-3.5"
                    >
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border bg-muted">
                        <Image
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatPrice(item.priceAtPurchase)} × {item.quantity}{" "}
                          ชิ้น
                        </p>
                      </div>

                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}

                  {remainingCount > 0 ? (
                    <p className="py-2.5 text-center text-xs text-muted-foreground">
                      และสินค้าอื่นอีก {remainingCount} รายการ
                    </p>
                  ) : null}
                </CardContent>

                <Separator />

                <CardFooter className="flex flex-col gap-3 py-3.5">
                  {order.status === OrderStatus.PENDING ? (
                    <PendingOrderActions
                      orderId={order.id}
                      paymentDeadlineFormatted={formatDateTime(
                        order.paymentDeadline
                      )}
                      layout="compact"
                    />
                  ) : null}

                  <div className="flex w-full flex-wrap items-center justify-between gap-3">
                    <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                      จัดส่งถึง: {order.shippingAddress.replace(/\n/g, " • ")}
                    </p>
                    <Link
                      href={`/orders/${order.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" })
                      )}
                    >
                      <span>ดูรายละเอียดคำสั่งซื้อ</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrdersListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28 rounded-full" />
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: OrdersSearchParams;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-1 border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          ประวัติการสั่งซื้อของฉัน
        </h1>
        <p className="text-sm text-muted-foreground">
          ติดตามสถานะและตรวจสอบรายละเอียดบิลคำสั่งซื้อย้อนหลังทั้งหมดของคุณ
        </p>
      </div>

      <Suspense fallback={<OrdersListSkeleton />}>
        <CustomerOrdersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
