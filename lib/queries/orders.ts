import "server-only";

import { OrderStatus, type Prisma } from "@/lib/generated/prisma/client";
import {
  getOrderPaymentDeadline,
  ORDER_PAYMENT_WINDOW_MS,
} from "@/lib/order-expiration";
import { prisma } from "@/lib/prisma";
import { syncPendingOrderWithStripe } from "@/lib/services/order-fulfillment";

export interface SerializedOrderItem {
  id: string;
  productId: string;
  quantity: number;
  priceAtPurchase: number;
  lineTotal: number;
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string;
    isActive: boolean;
  };
}

export interface SerializedCustomerOrder {
  id: string;
  userId: string;
  status: OrderStatus;
  totalAmount: number;
  stripeSessionId: string | null;
  shippingAddress: string;
  createdAt: Date;
  updatedAt: Date;
  paymentDeadline: Date;
  itemCount: number;
  items: SerializedOrderItem[];
}

export interface CustomerOrdersSummary {
  orders: SerializedCustomerOrder[];
  counts: {
    all: number;
    [OrderStatus.PENDING]: number;
    [OrderStatus.PAID]: number;
    [OrderStatus.SHIPPED]: number;
    [OrderStatus.CANCELLED]: number;
  };
}

const VALID_STATUSES = new Set<string>(Object.values(OrderStatus));

export function parseOrderStatusFilter(
  raw: string | string[] | undefined
): OrderStatus | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  const upper = value.trim().toUpperCase();
  return VALID_STATUSES.has(upper) ? (upper as OrderStatus) : undefined;
}

const orderWithItemsInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          imageUrl: true,
          isActive: true,
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

type OrderWithItems = Prisma.OrderGetPayload<{
  include: typeof orderWithItemsInclude;
}>;

function serializeOrder(order: OrderWithItems): SerializedCustomerOrder {
  const items: SerializedOrderItem[] = order.items.map((item) => {
    const priceAtPurchase = Number(item.priceAtPurchase);
    const lineTotal =
      (Math.round(priceAtPurchase * 100) * item.quantity) / 100;

    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      priceAtPurchase,
      lineTotal,
      product: item.product,
    };
  });

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: order.id,
    userId: order.userId,
    status: order.status,
    totalAmount: Number(order.totalAmount),
    stripeSessionId: order.stripeSessionId,
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    paymentDeadline: getOrderPaymentDeadline(order.createdAt),
    itemCount,
    items,
  };
}

/**
 * Automatically cancels any PENDING orders for this user that exceeded
 * the 24-hour payment window (uses the [userId, createdAt] composite index).
 */
export async function expireStalePendingOrdersForUser(
  userId: string
): Promise<void> {
  const cutoff = new Date(Date.now() - ORDER_PAYMENT_WINDOW_MS);

  await prisma.order.updateMany({
    where: {
      userId,
      status: OrderStatus.PENDING,
      createdAt: { lte: cutoff },
    },
    data: {
      status: OrderStatus.CANCELLED,
    },
  });
}

/**
 * Fetches orders strictly owned by the given userId, with optional status filter.
 */
export async function getCustomerOrders(
  userId: string,
  statusFilter?: OrderStatus
): Promise<CustomerOrdersSummary> {
  await expireStalePendingOrdersForUser(userId);

  const [rows, groupedCounts] = await Promise.all([
    prisma.order.findMany({
      where: {
        userId,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: orderWithItemsInclude,
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  const counts = {
    all: 0,
    [OrderStatus.PENDING]: 0,
    [OrderStatus.PAID]: 0,
    [OrderStatus.SHIPPED]: 0,
    [OrderStatus.CANCELLED]: 0,
  };

  for (const row of groupedCounts) {
    counts[row.status] = row._count._all;
    counts.all += row._count._all;
  }

  return {
    orders: rows.map(serializeOrder),
    counts,
  };
}

/**
 * IDOR-protected order detail lookup.
 * Only returns the order if BOTH id and userId match.
 */
export async function getCustomerOrderById(
  orderId: string,
  userId: string
): Promise<SerializedCustomerOrder | null> {
  const cleanId = orderId.trim();
  if (!cleanId) return null;

  await expireStalePendingOrdersForUser(userId);

  const order = await prisma.order.findFirst({
    where: {
      id: cleanId,
      userId,
    },
    include: orderWithItemsInclude,
  });

  if (!order) return null;

  // Fallback sync if a PENDING order was already paid on Stripe before webhook arrived
  if (order.status === OrderStatus.PENDING && order.stripeSessionId) {
    const synced = await syncPendingOrderWithStripe({
      orderId: order.id,
      stripeSessionId: order.stripeSessionId,
    });
    if (synced) {
      const refreshed = await prisma.order.findFirst({
        where: { id: order.id, userId },
        include: orderWithItemsInclude,
      });
      if (refreshed) {
        return serializeOrder(refreshed);
      }
    }
  }

  return serializeOrder(order);
}
