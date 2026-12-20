"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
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
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function CartDrawer() {
  const { data: session } = useSession();

  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const isDrawerOpen = useCartStore((state) => state.isDrawerOpen);
  const setDrawerOpen = useCartStore((state) => state.setDrawerOpen);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const visibleItems = hasHydrated ? items : [];
  const totalItems = selectTotalItems(visibleItems);
  const subtotal = selectSubtotal(visibleItems);
  const badgeLabel = totalItems > 99 ? "99+" : String(totalItems);

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={`เปิดตะกร้าสินค้า (${totalItems} ชิ้น)`}
          />
        }
      >
        <ShoppingBag className="size-4" />
        {totalItems > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
            {badgeLabel}
          </span>
        ) : null}
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b px-5 py-4 pr-12">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="flex items-center gap-2 text-base font-semibold">
              <span>ตะกร้าสินค้า</span>
              <Badge variant="secondary" className="text-xs">
                {totalItems} ชิ้น
              </Badge>
            </SheetTitle>

            {visibleItems.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={clearCart}
                className="text-muted-foreground hover:text-destructive"
              >
                ล้างตะกร้า
              </Button>
            ) : null}
          </div>
          <SheetDescription className="text-xs">
            ตรวจสอบรายการสินค้าและจำนวนก่อนดำเนินการชำระเงิน
          </SheetDescription>
        </SheetHeader>

        {visibleItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <ShoppingBag className="size-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold">ตะกร้าสินค้าของคุณยังว่างอยู่</p>
              <p className="text-xs text-muted-foreground">
                เลือกชมสินค้าที่ชอบแล้วกดใส่ตะกร้าได้เลย
              </p>
            </div>
            <Link
              href="/"
              onClick={() => setDrawerOpen(false)}
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "mt-2"
              )}
            >
              เลือกซื้อสินค้า
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {visibleItems.map((item) => {
                const isAtMax = item.quantity >= item.stock;
                const lineTotal =
                  (Math.round(item.price * 100) * item.quantity) / 100;

                return (
                  <div
                    key={item.productId}
                    className="flex gap-3.5 border-b pb-4 last:border-b-0 last:pb-0"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="relative size-20 shrink-0 overflow-hidden rounded-lg border bg-muted"
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="line-clamp-2 text-sm font-medium leading-snug hover:underline"
                        >
                          {item.name}
                        </Link>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`ลบ ${item.name} ออกจากตะกร้า`}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {formatPrice(item.price)} / ชิ้น
                      </p>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                        <div className="inline-flex items-center rounded-md border bg-background">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={item.quantity <= 1}
                            onClick={() => decrementItem(item.productId)}
                            aria-label={`ลดจำนวน ${item.name}`}
                            className="rounded-r-none"
                          >
                            <Minus className="size-3" />
                          </Button>
                          <span className="min-w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={isAtMax}
                            onClick={() => incrementItem(item.productId)}
                            aria-label={`เพิ่มจำนวน ${item.name}`}
                            className="rounded-l-none"
                          >
                            <Plus className="size-3" />
                          </Button>
                        </div>

                        <span className="text-sm font-semibold tabular-nums">
                          {formatPrice(lineTotal)}
                        </span>
                      </div>

                      {isAtMax ? (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          ถึงจำนวนสต็อกสูงสุดแล้ว ({item.stock} ชิ้น)
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <SheetFooter className="border-t bg-muted/20 px-5 py-4">
              <div className="space-y-2 pb-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    ยอดรวมสินค้า ({totalItems} ชิ้น)
                  </span>
                  <span className="text-base font-bold tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  ราคาสุทธิจะถูกตรวจสอบจากฐานข้อมูลอีกครั้งในขั้นตอนชำระเงิน
                </p>
              </div>

              <Separator />

              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full"
                  )}
                >
                  <span>ดูหน้าตะกร้าสินค้า</span>
                  <ArrowRight className="size-4" />
                </Link>

                {session ? (
                  <Link
                    href="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "w-full"
                    )}
                  >
                    <span>ดำเนินการชำระเงิน</span>
                    <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <Link
                    href="/login?callbackUrl=/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "w-full"
                    )}
                  >
                    <Lock className="size-4" />
                    <span>เข้าสู่ระบบเพื่อชำระเงิน</span>
                  </Link>
                )}
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
