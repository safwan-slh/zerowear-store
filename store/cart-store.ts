"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartProductInput {
  productId: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  categoryName: string;
}

export interface CartItem extends CartProductInput {
  quantity: number;
}

export interface AddToCartResult {
  added: number;
  maxReached: boolean;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  hasHydrated: boolean;

  addItem: (product: CartProductInput, quantity?: number) => AddToCartResult;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,
      hasHydrated: false,

      addItem: (product, requestedQuantity = 1) => {
        const safeStock = Math.max(0, Math.floor(product.stock));
        const safeRequested = Math.max(1, Math.floor(requestedQuantity));

        if (safeStock <= 0) {
          return { added: 0, maxReached: true };
        }

        const existing = get().items.find(
          (item) => item.productId === product.productId
        );

        if (existing) {
          const remainingCapacity = Math.max(0, safeStock - existing.quantity);
          const added = Math.min(safeRequested, remainingCapacity);
          const nextQuantity = Math.min(
            existing.quantity + added,
            safeStock
          );

          set((state) => ({
            items: state.items.map((item) =>
              item.productId === product.productId
                ? {
                    ...item,
                    name: product.name,
                    slug: product.slug,
                    price: product.price,
                    imageUrl: product.imageUrl,
                    stock: safeStock,
                    categoryName: product.categoryName,
                    quantity: nextQuantity,
                  }
                : item
            ),
          }));

          return {
            added,
            maxReached: nextQuantity >= safeStock,
          };
        }

        const added = Math.min(safeRequested, safeStock);
        set((state) => ({
          items: [
            ...state.items,
            {
              ...product,
              stock: safeStock,
              quantity: added,
            },
          ],
        }));

        return {
          added,
          maxReached: added >= safeStock,
        };
      },

      incrementItem: (productId) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (item.productId !== productId) return item;
            if (item.quantity >= item.stock) return item;
            return { ...item, quantity: item.quantity + 1 };
          }),
        }));
      },

      decrementItem: (productId) => {
        set((state) => ({
          items: state.items.map((item) => {
            if (item.productId !== productId) return item;
            if (item.quantity <= 1) return item;
            return { ...item, quantity: item.quantity - 1 };
          }),
        }));
      },

      updateQuantity: (productId, quantity) => {
        const parsed = Math.floor(quantity);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          set((state) => ({
            items: state.items.filter((item) => item.productId !== productId),
          }));
          return;
        }

        set((state) => ({
          items: state.items.map((item) => {
            if (item.productId !== productId) return item;
            const clamped = Math.min(Math.max(1, parsed), item.stock);
            return { ...item, quantity: clamped };
          }),
        }));
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        }));
      },

      clearCart: () => set({ items: [] }),

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      setDrawerOpen: (open) => set({ isDrawerOpen: open }),
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
    }),
    {
      name: "zerowear-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export function selectTotalItems(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function selectSubtotal(items: CartItem[]): number {
  const totalSatang = items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
    0
  );
  return totalSatang / 100;
}
