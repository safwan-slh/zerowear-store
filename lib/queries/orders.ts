import "server-only";

import { OrderStatus, type Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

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
    itemCount,
    items,
  };
}

/**
 * Fetches orders strictly owned by the given userId, with optional status filter.
 */
export async function getCustomerOrders(
  userId: string,
  statusFilter?: OrderStatus
): Promise<CustomerOrdersSummary> {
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

  const order = await prisma.order.findFirst({
    where: {
      id: cleanId,
      userId,
    },
    include: orderWithItemsInclude,
  });

  if (!order) return null;
  return serializeOrder(order);
}
