import "server-only";

import { OrderStatus } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export class InsufficientStockError extends Error {
  readonly productId: string;
  readonly requestedQuantity: number;

  constructor(productId: string, requestedQuantity: number) {
    super(
      `Insufficient stock for product ${productId} (requested ${requestedQuantity})`
    );
    this.name = "InsufficientStockError";
    this.productId = productId;
    this.requestedQuantity = requestedQuantity;
  }
}

export type FulfillmentResult =
  | { outcome: "fulfilled"; orderId: string }
  | { outcome: "already_processed"; orderId: string }
  | { outcome: "not_found" }
  | { outcome: "insufficient_stock"; orderId: string; productId: string };

/**
 * Atomically transitions a PENDING order to PAID and deducts product stock
 * inside a single Prisma transaction.
 *
 * Guarantees:
 * - Idempotency: Duplicate or concurrent webhooks never deduct stock twice.
 * - No negative stock: Every deduction checks `stock: { gte: quantity }`;
 *   if any item lacks stock, the entire transaction rolls back.
 */
export async function fulfillPaidOrder(params: {
  orderId?: string | null;
  stripeSessionId: string;
}): Promise<FulfillmentResult> {
  const { orderId, stripeSessionId } = params;

  try {
    return await prisma.$transaction(async (tx) => {
      const order = orderId
        ? await tx.order.findUnique({
            where: { id: orderId },
            include: { items: true },
          })
        : await tx.order.findUnique({
            where: { stripeSessionId },
            include: { items: true },
          });

      if (!order) {
        return { outcome: "not_found" } as const;
      }

      if (
        order.status === OrderStatus.PAID ||
        order.status === OrderStatus.SHIPPED
      ) {
        return { outcome: "already_processed", orderId: order.id } as const;
      }

      // Atomic idempotency claim: only one concurrent caller can move PENDING -> PAID
      const claimed = await tx.order.updateMany({
        where: {
          id: order.id,
          status: OrderStatus.PENDING,
        },
        data: {
          status: OrderStatus.PAID,
          stripeSessionId,
        },
      });

      if (claimed.count === 0) {
        return { outcome: "already_processed", orderId: order.id } as const;
      }

      // Deduct stock atomically for every item with gte guard
      for (const item of order.items) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new InsufficientStockError(item.productId, item.quantity);
        }
      }

      return { outcome: "fulfilled", orderId: order.id } as const;
    });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      // Transaction was rolled back; cancel the PENDING order so stock stays >= 0
      const targetOrder = orderId
        ? { id: orderId }
        : await prisma.order.findUnique({
            where: { stripeSessionId },
            select: { id: true },
          });

      if (targetOrder) {
        await prisma.order.updateMany({
          where: {
            id: targetOrder.id,
            status: OrderStatus.PENDING,
          },
          data: { status: OrderStatus.CANCELLED },
        });
      }

      console.error(
        `[Stripe Webhook] Stock deduction rolled back for order ${targetOrder?.id ?? "unknown"}: ${error.message}`
      );

      return {
        outcome: "insufficient_stock",
        orderId: targetOrder?.id ?? "",
        productId: error.productId,
      };
    }

    throw error;
  }
}

export async function cancelExpiredOrder(params: {
  orderId?: string | null;
  stripeSessionId: string;
}): Promise<void> {
  const { orderId, stripeSessionId } = params;

  if (orderId) {
    await prisma.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.PENDING,
      },
      data: { status: OrderStatus.CANCELLED },
    });
    return;
  }

  await prisma.order.updateMany({
    where: {
      stripeSessionId,
      status: OrderStatus.PENDING,
    },
    data: { status: OrderStatus.CANCELLED },
  });
}

/**
 * Fallback sync against Stripe's official Server API for a PENDING order.
 * Safe to call alongside webhooks because fulfillPaidOrder() is atomic and idempotent.
 */
export async function syncPendingOrderWithStripe(params: {
  orderId: string;
  stripeSessionId: string | null;
}): Promise<boolean> {
  if (!params.stripeSessionId) return false;

  try {
    const stripe = getStripe();
    const checkoutSession = await stripe.checkout.sessions.retrieve(
      params.stripeSessionId
    );

    if (
      checkoutSession.status === "complete" &&
      checkoutSession.payment_status === "paid"
    ) {
      await fulfillPaidOrder({
        orderId: params.orderId,
        stripeSessionId: checkoutSession.id,
      });
      return true;
    }

    if (checkoutSession.status === "expired") {
      await cancelExpiredOrder({
        orderId: params.orderId,
        stripeSessionId: checkoutSession.id,
      });
      return true;
    }
  } catch (error) {
    console.error(
      `[Stripe Sync] Failed to sync pending order ${params.orderId}:`,
      error
    );
  }

  return false;
}
