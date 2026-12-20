"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCartStore, type CartProductInput } from "@/store/cart-store";
import { Button } from "@/components/ui/button";

interface AddToCartButtonProps {
  product: CartProductInput;
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const openDrawer = useCartStore((state) => state.openDrawer);

  const inCartQty = hasHydrated
    ? (items.find((item) => item.productId === product.productId)?.quantity ??
      0)
    : 0;

  const isOutOfStock = product.stock <= 0;
  const remainingStock = Math.max(0, product.stock - inCartQty);
  const isMaxInCart = !isOutOfStock && remainingStock === 0;

  const [selectedQty, setSelectedQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Clamp displayed quantity whenever remainingStock shrinks (without setState in useEffect)
  const clampedQty =
    remainingStock > 0 ? Math.min(Math.max(1, selectedQty), remainingStock) : 1;

  function handleAdd() {
    if (isOutOfStock || isMaxInCart) return;

    const result = addItem(product, clampedQty);
    if (result.added > 0) {
      setSelectedQty(1);
      setJustAdded(true);
      openDrawer();
      window.setTimeout(() => setJustAdded(false), 1500);
    }
  }

  if (isOutOfStock) {
    return (
      <Button
        type="button"
        size="lg"
        disabled
        className="h-11 w-full text-sm font-semibold"
      >
        <ShoppingBag className="size-4" />
        <span>สินค้าหมดชั่วคราว</span>
      </Button>
    );
  }

  if (isMaxInCart) {
    return (
      <div className="space-y-2.5">
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">
          คุณเพิ่มสินค้านี้ลงตะกร้าครบจำนวนสต็อกที่มีแล้ว ({inCartQty}/
          {product.stock} ชิ้น)
        </p>
        <Button
          type="button"
          size="lg"
          variant="secondary"
          onClick={openDrawer}
          className="h-11 w-full text-sm font-semibold"
        >
          <ShoppingBag className="size-4" />
          <span>เปิดตะกร้าสินค้า</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {/* Quantity Stepper */}
        <div
          className="inline-flex h-11 items-center rounded-lg border bg-background"
          role="group"
          aria-label="เลือกจำนวนสินค้า"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-full w-10 rounded-r-none"
            disabled={clampedQty <= 1}
            onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
            aria-label="ลดจำนวน"
          >
            <Minus className="size-4" />
          </Button>
          <span className="min-w-10 text-center text-sm font-semibold tabular-nums">
            {clampedQty}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-full w-10 rounded-l-none"
            disabled={clampedQty >= remainingStock}
            onClick={() =>
              setSelectedQty((q) => Math.min(remainingStock, q + 1))
            }
            aria-label="เพิ่มจำนวน"
          >
            <Plus className="size-4" />
          </Button>
        </div>

        {/* Add to Cart CTA */}
        <Button
          type="button"
          size="lg"
          onClick={handleAdd}
          className="h-11 flex-1 text-sm font-semibold"
        >
          {justAdded ? (
            <>
              <Check className="size-4" />
              <span>เพิ่มลงตะกร้าแล้ว</span>
            </>
          ) : (
            <>
              <ShoppingBag className="size-4" />
              <span>เพิ่มลงตะกร้า</span>
            </>
          )}
        </Button>
      </div>

      {inCartQty > 0 ? (
        <p className="text-xs text-muted-foreground">
          ในตะกร้ามีแล้ว{" "}
          <span className="font-medium text-foreground">{inCartQty}</span> ชิ้น
          (เพิ่มได้อีกสูงสุด{" "}
          <span className="font-medium text-foreground">{remainingStock}</span>{" "}
          ชิ้น)
        </p>
      ) : null}
    </div>
  );
}
