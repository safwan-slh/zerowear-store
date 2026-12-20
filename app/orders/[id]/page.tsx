import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  Truck,
} from "lucide-react";
import { OrderStatus } from "@/lib/generated/prisma/client";
import { requireAuth } from "@/lib/auth-helpers";
import { formatDateTime, formatPrice } from "@/lib/format";
import { getCustomerOrderById } from "@/lib/queries/orders";
import {
  ORDER_STATUS_CONFIG,
  OrderStatusBadge,
} from "@/components/orders/order-status-badge";
import { PendingOrderActions } from "@/components/orders/pending-order-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "รายละเอียดคำสั่งซื้อ | ZEROWEAR",
};

type OrderDetailParams = Promise<{ id: string }>;

const PROGRESS_STEPS = [
  { status: OrderStatus.PENDING, label: "สร้างคำสั่งซื้อ", icon: Clock },
  { status: OrderStatus.PAID, label: "ชำระเงินแล้ว", icon: CheckCircle2 },
  { status: OrderStatus.SHIPPED, label: "จัดส่งแล้ว", icon: Truck },
] as const;

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case OrderStatus.PENDING:
      return 0;
    case OrderStatus.PAID:
      return 1;
    case OrderStatus.SHIPPED:
      return 2;
    case OrderStatus.CANCELLED:
    default:
      return -1;
  }
}

async function OrderDetailContent({ params }: { params: OrderDetailParams }) {
  const session = await requireAuth();
  const { id } = await params;

  // IDOR Protection: strictly enforces order.userId === session.user.id
  const order = await getCustomerOrderById(id, session.user.id);
  if (!order) {
    notFound();
  }

  const statusMeta = ORDER_STATUS_CONFIG[order.status];
  const activeStep = getStepIndex(order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/orders"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="size-4" />
          <span>กลับไปประวัติการสั่งซื้อ</span>
        </Link>
      </div>

      {/* Order Header & Progress */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle className="font-mono text-xl">
                  คำสั่งซื้อ #{order.id.slice(0, 8).toUpperCase()}
                </CardTitle>
                <OrderStatusBadge status={order.status} />
              </div>
              <CardDescription className="space-y-1">
                <span className="block font-mono text-xs">
                  Order ID: {order.id}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <Calendar className="size-3.5" />
                  สั่งซื้อเมื่อ {formatDateTime(order.createdAt)} • อัปเดตล่าสุด{" "}
                  {formatDateTime(order.updatedAt)}
                </span>
              </CardDescription>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground">ยอดชำระสุทธิ</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatPrice(order.totalAmount)}
              </p>
            </div>
          </div>

          <p className="rounded-lg bg-muted/40 px-3.5 py-2.5 text-sm text-muted-foreground">
            {statusMeta.description}
          </p>

          {order.status === OrderStatus.PENDING ? (
            <PendingOrderActions
              orderId={order.id}
              paymentDeadlineFormatted={formatDateTime(order.paymentDeadline)}
              layout="banner"
            />
          ) : null}
        </CardHeader>

        {activeStep >= 0 ? (
          <CardContent className="pt-0">
            <ol className="grid grid-cols-3 gap-2 pt-2">
              {PROGRESS_STEPS.map((step, index) => {
                const Icon = step.icon;
                const isReached = index <= activeStep;
                return (
                  <li
                    key={step.status}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-center text-xs transition-colors",
                      isReached
                        ? "border-primary/40 bg-primary/5 font-medium text-foreground"
                        : "border-dashed bg-muted/20 text-muted-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4",
                        isReached ? "text-primary" : "text-muted-foreground/60"
                      )}
                    />
                    <span>{step.label}</span>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        ) : null}
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Items List (Strictly uses priceAtPurchase) */}
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="size-4" />
              <span>รายการสินค้า ({order.itemCount} ชิ้น)</span>
            </CardTitle>
            <CardDescription>
              ราคาต่อชิ้นแสดงตามราคาจริง ณ เวลาที่สั่งซื้อ (priceAtPurchase)
            </CardDescription>
          </CardHeader>

          <CardContent className="divide-y pt-0">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-4">
                  <div className="relative size-18 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.product.isActive ? (
                        <Link
                          href={`/products/${item.product.slug}`}
                          className="text-sm font-semibold hover:underline"
                        >
                          {item.product.name}
                        </Link>
                      ) : (
                        <>
                          <span className="text-sm font-semibold">
                            {item.product.name}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            ปิดการขายแล้ว
                          </Badge>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      ราคา ณ วันที่สั่งซื้อ: {formatPrice(item.priceAtPurchase)}{" "}
                      × {item.quantity} ชิ้น
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Sidebar: Summary & Shipping */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">สรุปยอดคำสั่งซื้อ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  ราคาสินค้า ({order.itemCount} ชิ้น)
                </span>
                <span className="font-medium tabular-nums">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">ค่าจัดส่ง</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  ฟรี
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-base">
                <span className="font-semibold">ยอดรวมสุทธิ</span>
                <span className="font-bold tabular-nums">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="size-4" />
                <span>ที่อยู่จัดส่ง</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {order.shippingAddress}
              </p>
            </CardContent>
          </Card>

          {order.stripeSessionId ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="size-4" />
                  <span>ข้อมูลการชำระเงิน</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-xs text-muted-foreground">
                <p>ช่องทาง: Stripe Checkout</p>
                <p className="font-mono break-all">
                  Ref: {order.stripeSessionId}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-xl lg:col-span-8" />
        <Skeleton className="h-72 rounded-xl lg:col-span-4" />
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: OrderDetailParams;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<OrderDetailSkeleton />}>
        <OrderDetailContent params={params} />
      </Suspense>
    </div>
  );
}
