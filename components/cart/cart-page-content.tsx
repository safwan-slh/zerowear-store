"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { formatPrice } from "@/lib/format";
import {
  selectSubtotal,
  selectTotalItems,
  useCartStore,
} from "@/store/cart-store";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function CartPageContent() {
  const { data: session } = useSession();

  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  if (!hasHydrated) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const totalItems = selectTotalItems(items);
  const subtotal = selectSubtotal(items);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed bg-muted/20 px-6 py-20 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="size-7 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">ตะกร้าสินค้าของคุณยังว่างอยู่</h2>
          <p className="text-sm text-muted-foreground">
            ยังไม่มีสินค้าในตะกร้า ลองกลับไปเลือกชมสินค้าที่หน้าร้านได้เลย
          </p>
        </div>
        <Link
          href="/"
          className={cn(buttonVariants({ variant: "default" }), "mt-2")}
        >
          <ArrowLeft className="size-4" />
          <span>ไปเลือกซื้อสินค้า</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Items List */}
      <div className="space-y-4 lg:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">รายการสินค้าในตะกร้า</h2>
            <Badge variant="secondary">{totalItems} ชิ้น</Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearCart}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
            <span>ล้างตะกร้าทั้งหมด</span>
          </Button>
        </div>

        <div className="divide-y rounded-xl border bg-card">
          {items.map((item) => {
            const isAtMax = item.quantity >= item.stock;
            const lineTotal =
              (Math.round(item.price * 100) * item.quantity) / 100;

            return (
              <div
                key={item.productId}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex gap-4 sm:flex-1">
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative size-24 shrink-0 overflow-hidden rounded-lg border bg-muted sm:size-28"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      {item.categoryName}
                    </span>

                    <Link
                      href={`/products/${item.slug}`}
                      className="line-clamp-2 text-sm font-semibold hover:underline sm:text-base"
                    >
                      {item.name}
                    </Link>

                    <p className="text-sm text-muted-foreground">
                      {formatPrice(item.price)} / ชิ้น
                    </p>

                    <p className="text-xs text-muted-foreground">
                      สต็อกคงเหลือ {item.stock} ชิ้น
                    </p>

                    {isAtMax ? (
                      <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                        ถึงจำนวนสต็อกสูงสุดที่มีแล้ว
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Quantity & Line Total */}
                <div className="flex items-center justify-between gap-4 border-t pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <span className="text-base font-bold tabular-nums">
                    {formatPrice(lineTotal)}
                  </span>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border bg-background">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={item.quantity <= 1}
                        onClick={() => decrementItem(item.productId)}
                        aria-label={`ลดจำนวน ${item.name}`}
                        className="rounded-r-none"
                      >
                        <Minus className="size-3.5" />
                      </Button>
                      <span className="min-w-9 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isAtMax}
                        onClick={() => incrementItem(item.productId)}
                        aria-label={`เพิ่มจำนวน ${item.name}`}
                        className="rounded-l-none"
                      >
                        <Plus className="size-3.5" />
                      </Button>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`ลบ ${item.name} ออกจากตะกร้า`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <Link
          href="/"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="size-4" />
          <span>เลือกซื้อสินค้าเพิ่ม</span>
        </Link>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-1">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle className="text-base">สรุปคำสั่งซื้อ</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                ราคาสินค้า ({totalItems} ชิ้น)
              </span>
              <span className="font-medium tabular-nums">
                {formatPrice(subtotal)}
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
              <span className="font-semibold">ยอดรวมทั้งหมด</span>
              <span className="font-bold tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>

            <p className="text-xs text-muted-foreground">
              ระบบจะคำนวณราคาและตรวจสอบสต็อกจริงจากฐานข้อมูลอีกครั้งก่อนสร้างรายการชำระเงิน
            </p>
          </CardContent>

          <CardFooter className="flex flex-col gap-2.5">
            {session ? (
              <Button
                type="button"
                size="lg"
                disabled
                className="h-11 w-full font-semibold"
                title="ระบบ Checkout และชำระเงินผ่าน Stripe จะเปิดใช้งานใน Phase 5"
              >
                ดำเนินการชำระเงิน (พร้อมใช้งานใน Phase 5)
              </Button>
            ) : (
              <>
                <Link
                  href="/login?callbackUrl=/cart"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "h-11 w-full font-semibold"
                  )}
                >
                  <Lock className="size-4" />
                  <span>เข้าสู่ระบบเพื่อชำระเงิน</span>
                </Link>
                <p className="text-center text-xs text-muted-foreground">
                  สินค้าในตะกร้าของคุณจะยังคงอยู่หลังเข้าสู่ระบบ
                </p>
              </>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
