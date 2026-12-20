"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { Button } from "@/components/ui/button";

export function ClearCartOnSuccess() {
  const clearCart = useCartStore((state) => state.clearCart);
  const hasHydrated = useCartStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hasHydrated) {
      clearCart();
    }
  }, [hasHydrated, clearCart]);

  return null;
}

export function RefreshOrderStatusButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => router.refresh()}
    >
      <RefreshCw className="size-3.5" />
      <span>รีเฟรชสถานะ</span>
    </Button>
  );
}
