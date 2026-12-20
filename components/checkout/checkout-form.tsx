"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Loader2,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { formatPrice } from "@/lib/format";
import {
  formatShippingAddress,
  shippingAddressFormSchema,
  type ShippingAddressFormInput,
} from "@/lib/validations/checkout";
import {
  selectSubtotal,
  selectTotalItems,
  useCartStore,
} from "@/store/cart-store";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface CheckoutFormProps {
  defaultRecipientName: string;
  userEmail: string;
}

export function CheckoutForm({
  defaultRecipientName,
  userEmail,
}: CheckoutFormProps) {
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);

  const [serverError, setServerError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ShippingAddressFormInput>({
    resolver: zodResolver(shippingAddressFormSchema),
    defaultValues: {
      recipientName: defaultRecipientName,
      phone: "",
      addressLine: "",
      province: "",
      postalCode: "",
      note: "",
    },
  });

  if (!hasHydrated) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <Skeleton className="h-[460px] rounded-xl lg:col-span-7" />
        <Skeleton className="h-[360px] rounded-xl lg:col-span-5" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed bg-muted/20 px-6 py-20 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="size-7 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">ไม่มีสินค้าในตะกร้า</h2>
          <p className="text-sm text-muted-foreground">
            กรุณาเลือกสินค้าใส่ตะกร้าก่อนดำเนินการชำระเงิน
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

  const totalItems = selectTotalItems(items);
  const subtotal = selectSubtotal(items);
  const isBusy = isSubmitting || isRedirecting;

  async function onSubmit(values: ShippingAddressFormInput) {
    setServerError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          shippingAddress: formatShippingAddress(values),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !data.url) {
        setServerError(
          data.error || "ไม่สามารถสร้างรายการชำระเงินได้ กรุณาลองใหม่อีกครั้ง"
        );
        return;
      }

      setIsRedirecting(true);
      window.location.assign(data.url);
    } catch {
      setServerError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      {/* Shipping Address Form */}
      <div className="space-y-4 lg:col-span-7">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">ข้อมูลที่อยู่จัดส่ง</CardTitle>
            <CardDescription>
              ใบเสร็จและการยืนยันคำสั่งซื้อจะส่งไปยัง {userEmail}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {serverError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="checkout-recipient">ชื่อ-นามสกุล ผู้รับ</Label>
                <Input
                  id="checkout-recipient"
                  autoComplete="name"
                  placeholder="สมชาย ใจดี"
                  aria-invalid={Boolean(errors.recipientName)}
                  disabled={isBusy}
                  {...register("recipientName")}
                />
                {errors.recipientName ? (
                  <p className="text-xs text-destructive">
                    {errors.recipientName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkout-phone">เบอร์โทรศัพท์</Label>
                <Input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="081-234-5678"
                  aria-invalid={Boolean(errors.phone)}
                  disabled={isBusy}
                  {...register("phone")}
                />
                {errors.phone ? (
                  <p className="text-xs text-destructive">
                    {errors.phone.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-address">
                ที่อยู่ (บ้านเลขที่ อาคาร ซอย ถนน แขวง/ตำบล เขต/อำเภอ)
              </Label>
              <Textarea
                id="checkout-address"
                rows={3}
                autoComplete="street-address"
                placeholder="99/9 อาคารเอบีซี ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย"
                aria-invalid={Boolean(errors.addressLine)}
                disabled={isBusy}
                {...register("addressLine")}
              />
              {errors.addressLine ? (
                <p className="text-xs text-destructive">
                  {errors.addressLine.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="checkout-province">จังหวัด</Label>
                <Input
                  id="checkout-province"
                  autoComplete="address-level1"
                  placeholder="กรุงเทพมหานคร"
                  aria-invalid={Boolean(errors.province)}
                  disabled={isBusy}
                  {...register("province")}
                />
                {errors.province ? (
                  <p className="text-xs text-destructive">
                    {errors.province.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkout-postal">รหัสไปรษณีย์</Label>
                <Input
                  id="checkout-postal"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  placeholder="10110"
                  aria-invalid={Boolean(errors.postalCode)}
                  disabled={isBusy}
                  {...register("postalCode")}
                />
                {errors.postalCode ? (
                  <p className="text-xs text-destructive">
                    {errors.postalCode.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-note">หมายเหตุเพิ่มเติม (ไม่บังคับ)</Label>
              <Input
                id="checkout-note"
                placeholder="เช่น โทรแจ้งก่อนจัดส่ง, ฝากไว้ที่นิติบุคคล"
                aria-invalid={Boolean(errors.note)}
                disabled={isBusy}
                {...register("note")}
              />
              {errors.note ? (
                <p className="text-xs text-destructive">
                  {errors.note.message}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Link
          href="/cart"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="size-4" />
          <span>กลับไปแก้ไขตะกร้าสินค้า</span>
        </Link>
      </div>

      {/* Order Summary & Stripe Submit */}
      <div className="lg:col-span-5">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle className="text-base">
              สรุปรายการสั่งซื้อ ({totalItems} ชิ้น)
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => {
                const lineTotal =
                  (Math.round(item.price * 100) * item.quantity) / 100;

                return (
                  <div
                    key={item.productId}
                    className="flex items-center gap-3 text-sm"
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-md border bg-muted">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatPrice(lineTotal)}
                    </span>
                  </div>
                );
              })}
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">ยอดรวมสินค้า</span>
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
            </div>

            <Separator />

            <div className="flex items-center justify-between text-base">
              <span className="font-semibold">ยอดชำระสุทธิ</span>
              <span className="text-lg font-bold tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button
              type="submit"
              size="lg"
              disabled={isBusy}
              className="h-11 w-full font-semibold"
            >
              {isBusy ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>
                    {isRedirecting
                      ? "กำลังพาไปยังหน้าชำระเงิน Stripe..."
                      : "กำลังสร้างรายการสั่งซื้อ..."}
                  </span>
                </>
              ) : (
                <>
                  <CreditCard className="size-4" />
                  <span>ชำระเงินผ่าน Stripe</span>
                </>
              )}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>คำนวณราคาจากฐานข้อมูลฝั่งเซิร์ฟเวอร์และชำระผ่าน Stripe</span>
            </p>
          </CardFooter>
        </Card>
      </div>
    </form>
  );
}
