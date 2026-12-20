"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus } from "@/lib/generated/prisma/client";
import { assertAuth, AuthError } from "@/lib/auth-helpers";
import {
  getStripeExpiresAt,
  isOrderPaymentExpired,
} from "@/lib/order-expiration";
import { prisma } from "@/lib/prisma";
import { fulfillPaidOrder } from "@/lib/services/order-fulfillment";
import { getAppUrl, getStripe } from "@/lib/stripe";

export type ResumePaymentResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export type CancelOrderResult =
  | { ok: true }
  | { ok: false; error: string };

async function expireStripeSessionSafely(stripeSessionId: string | null) {
  if (!stripeSessionId) return;
  try {
    const stripe = getStripe();
    await stripe.checkout.sessions.expire(stripeSessionId);
  } catch {
    // Ignore if already expired, completed, or unavailable in Stripe
  }
}

/**
 * Resumes Stripe payment for an owned PENDING order within the 24-hour window.
 */
export async function resumeOrderPaymentAction(
  orderId: string
): Promise<ResumePaymentResult> {
  try {
    const session = await assertAuth();
    const cleanId = orderId.trim();
    if (!cleanId) {
      return { ok: false, error: "ไม่พบหมายเลขคำสั่งซื้อ" };
    }

    // IDOR protection: strictly match both orderId and userId
    const order = await prisma.order.findFirst({
      where: {
        id: cleanId,
        userId: session.user.id,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                stock: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return { ok: false, error: "ไม่พบคำสั่งซื้อนี้ในบัญชีของคุณ" };
    }

    if (order.status !== OrderStatus.PENDING) {
      return {
        ok: false,
        error: "คำสั่งซื้อนี้ไม่ได้อยู่ในสถานะรอชำระเงินแล้ว",
      };
    }

    // Enforce strict 24-hour payment window
    if (isOrderPaymentExpired(order.createdAt)) {
      await prisma.order.updateMany({
        where: {
          id: order.id,
          userId: session.user.id,
          status: OrderStatus.PENDING,
        },
        data: { status: OrderStatus.CANCELLED },
      });
      await expireStripeSessionSafely(order.stripeSessionId);
      revalidatePath("/orders");
      revalidatePath(`/orders/${order.id}`);

      return {
        ok: false,
        error: "คำสั่งซื้อนี้เกินกำหนดชำระเงิน 24 ชั่วโมงแล้วและถูกยกเลิกอัตโนมัติ",
      };
    }

    // Verify all products are still active and have enough stock
    for (const item of order.items) {
      if (!item.product.isActive) {
        return {
          ok: false,
          error: `สินค้า "${item.product.name}" ถูกปิดการขายแล้ว ไม่สามารถชำระเงินต่อได้`,
        };
      }
      if (item.product.stock < item.quantity) {
        return {
          ok: false,
          error: `สินค้า "${item.product.name}" มีสต็อกคงเหลือ ${item.product.stock} ชิ้น (ออเดอร์นี้สั่ง ${item.quantity} ชิ้น)`,
        };
      }
    }

    const stripe = getStripe();

    // Reuse existing open Stripe Checkout Session if still valid
    if (order.stripeSessionId) {
      try {
        const existingSession = await stripe.checkout.sessions.retrieve(
          order.stripeSessionId
        );

        if (existingSession.status === "open" && existingSession.url) {
          return { ok: true, url: existingSession.url };
        }

        if (existingSession.status === "complete") {
          if (existingSession.payment_status === "paid") {
            await fulfillPaidOrder({
              orderId: order.id,
              stripeSessionId: existingSession.id,
            });
          }
          revalidatePath("/orders");
          revalidatePath(`/orders/${order.id}`);
          return {
            ok: false,
            error: "คำสั่งซื้อนี้ชำระเงินเรียบร้อยแล้ว ระบบได้อัปเดตสถานะเป็น PAID ให้แล้วครับ",
          };
        }
      } catch {
        // Fall through to create a fresh session within the remaining 24h window
      }
    }

    // Create a replacement Stripe Checkout Session using DB priceAtPurchase
    const appUrl = getAppUrl();
    const newSession = await stripe.checkout.sessions.create({
      mode: "payment",
      expires_at: getStripeExpiresAt(order.createdAt),
      customer_email: session.user.email,
      client_reference_id: order.id,
      metadata: {
        orderId: order.id,
        userId: session.user.id,
      },
      line_items: order.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "thb",
          unit_amount: Math.round(item.priceAtPurchase.mul(100).toNumber()),
          product_data: {
            name: item.product.name,
            images: item.product.imageUrl.startsWith("https://")
              ? [item.product.imageUrl]
              : undefined,
          },
        },
      })),
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout/cancel?order_id=${order.id}`,
    });

    if (!newSession.url) {
      return {
        ok: false,
        error: "ไม่สามารถสร้างลิงก์ชำระเงิน Stripe ได้ในขณะนี้",
      };
    }

    await prisma.order.updateMany({
      where: {
        id: order.id,
        userId: session.user.id,
        status: OrderStatus.PENDING,
      },
      data: { stripeSessionId: newSession.id },
    });

    return { ok: true, url: newSession.url };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    console.error("Failed to resume order payment:", error);
    return {
      ok: false,
      error: "ไม่สามารถเชื่อมต่อหน้าชำระเงินได้ กรุณาลองใหม่อีกครั้ง",
    };
  }
}

/**
 * Cancels an owned PENDING order and expires its open Stripe Checkout Session.
 * Paid / Shipped orders can NEVER be cancelled by customers.
 */
export async function cancelPendingOrderAction(
  orderId: string
): Promise<CancelOrderResult> {
  try {
    const session = await assertAuth();
    const cleanId = orderId.trim();
    if (!cleanId) {
      return { ok: false, error: "ไม่พบหมายเลขคำสั่งซื้อ" };
    }

    // IDOR protection: strictly match both orderId and userId
    const order = await prisma.order.findFirst({
      where: {
        id: cleanId,
        userId: session.user.id,
      },
      select: {
        id: true,
        status: true,
        stripeSessionId: true,
      },
    });

    if (!order) {
      return { ok: false, error: "ไม่พบคำสั่งซื้อนี้ในบัญชีของคุณ" };
    }

    if (order.status !== OrderStatus.PENDING) {
      return {
        ok: false,
        error: "สามารถยกเลิกได้เฉพาะคำสั่งซื้อที่ยังรอชำระเงิน (PENDING) เท่านั้น",
      };
    }

    const updated = await prisma.order.updateMany({
      where: {
        id: order.id,
        userId: session.user.id,
        status: OrderStatus.PENDING,
      },
      data: { status: OrderStatus.CANCELLED },
    });

    if (updated.count === 0) {
      return {
        ok: false,
        error: "สถานะคำสั่งซื้อเปลี่ยนแปลงไปแล้ว กรุณารีเฟรชหน้านี้",
      };
    }

    // Invalidate open Stripe Checkout URL so this cancelled order cannot be paid later
    await expireStripeSessionSafely(order.stripeSessionId);

    revalidatePath("/orders");
    revalidatePath(`/orders/${order.id}`);

    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    console.error("Failed to cancel pending order:", error);
    return {
      ok: false,
      error: "ไม่สามารถยกเลิกคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง",
    };
  }
}
