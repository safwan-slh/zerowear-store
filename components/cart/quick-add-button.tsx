"use client";

import { useState } from "react";
import { Check, Plus, ShoppingBag } from "lucide-react";
import { useCartStore, type CartProductInput } from "@/store/cart-store";
import { Button } from "@/components/ui/button";

interface QuickAddButtonProps {
  product: CartProductInput;
}

export function QuickAddButton({ product }: QuickAddButtonProps) {
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const addItem = useCartStore((state) => state.addItem);

  const [justAdded, setJustAdded] = useState(false);

  const inCartQty = hasHydrated
    ? (items.find((item) => item.productId === product.productId)?.quantity ??
      0)
    : 0;

  const isOutOfStock = product.stock <= 0;
  const isMaxReached = !isOutOfStock && inCartQty >= product.stock;

  function handleQuickAdd() {
    if (isOutOfStock || isMaxReached) return;
    const result = addItem(product, 1);
    if (result.added > 0) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1200);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant={justAdded ? "secondary" : "outline"}
      disabled={isOutOfStock || isMaxReached}
      onClick={handleQuickAdd}
      className="h-8 gap-1.5 text-xs font-medium"
      aria-label={`เพิ่ม ${product.name} ลงตะกร้า`}
    >
      {isOutOfStock ? (
        <span>สินค้าหมด</span>
      ) : isMaxReached ? (
        <span>ครบสต็อก ({product.stock})</span>
      ) : justAdded ? (
        <>
          <Check className="size-3.5" />
          <span>เพิ่มแล้ว</span>
        </>
      ) : (
        <>
          <ShoppingBag className="size-3.5" />
          <span>ใส่ตะกร้า</span>
          <Plus className="size-3" />
        </>
      )}
    </Button>
  );
}
