import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, Prisma } from "@/lib/generated/prisma/client";
import { assertAuth, AuthError } from "@/lib/auth-helpers";
import { getStripeExpiresAt } from "@/lib/order-expiration";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getStripe } from "@/lib/stripe";
import { createCheckoutPayloadSchema } from "@/lib/validations/checkout";

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authenticated user session
    const session = await assertAuth();

    // 2. Parse and validate request payload (prices are NEVER accepted from client)
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "รูปแบบข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const parsed = createCheckoutPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        { error: firstIssue || "ข้อมูลการสั่งซื้อไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { shippingAddress } = parsed.data;

    // Merge duplicate productIds in case the client sends duplicates
    const quantityByProductId = new Map<string, number>();
    for (const item of parsed.data.items) {
      quantityByProductId.set(
        item.productId,
        (quantityByProductId.get(item.productId) ?? 0) + item.quantity
      );
    }

    const requestedProductIds = Array.from(quantityByProductId.keys());

    // 3. Fetch authoritative product prices & stock strictly from Database
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: requestedProductIds },
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        price: true,
        stock: true,
        imageUrl: true,
      },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    for (const productId of requestedProductIds) {
      const product = productMap.get(productId);
      if (!product) {
        return NextResponse.json(
          { error: "มีสินค้าบางรายการไม่พร้อมจำหน่ายหรือถูกปิดการขายแล้ว" },
          { status: 400 }
        );
      }

      const requestedQty = quantityByProductId.get(productId) ?? 0;
      if (product.stock < requestedQty) {
        return NextResponse.json(
          {
            error: `สินค้า "${product.name}" มีสต็อกคงเหลือ ${product.stock} ชิ้น (คุณเลือก ${requestedQty} ชิ้น)`,
          },
          { status: 409 }
        );
      }
    }

    // 4. Compute exact totalAmount using Decimal arithmetic (never Float)
    let totalAmount = new Prisma.Decimal(0);
    const orderItemsData: {
      productId: string;
      quantity: number;
      priceAtPurchase: Prisma.Decimal;
    }[] = [];

    for (const productId of requestedProductIds) {
      const product = productMap.get(productId)!;
      const quantity = quantityByProductId.get(productId)!;

      totalAmount = totalAmount.add(product.price.mul(quantity));
      orderItemsData.push({
        productId: product.id,
        quantity,
        priceAtPurchase: product.price,
      });
    }

    // 5. Create PENDING Order + OrderItems with priceAtPurchase snapshot
    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        status: OrderStatus.PENDING,
        totalAmount,
        shippingAddress,
        items: {
          create: orderItemsData,
        },
      },
      select: {
        id: true,
        createdAt: true,
      },
    });

    // 6. Create Stripe Checkout Session using DB prices only (24h expiry)
    const stripe = getStripe();
    const appUrl = getAppUrl(request.nextUrl.origin);

    try {
      const checkoutSession = await stripe.checkout.sessions.create({
        mode: "payment",
        expires_at: getStripeExpiresAt(order.createdAt),
        customer_email: session.user.email,
        client_reference_id: order.id,
        metadata: {
          orderId: order.id,
          userId: session.user.id,
        },
        line_items: requestedProductIds.map((productId) => {
          const product = productMap.get(productId)!;
          const quantity = quantityByProductId.get(productId)!;
          const unitAmountSatang = Math.round(
            product.price.mul(100).toNumber()
          );

          return {
            quantity,
            price_data: {
              currency: "thb",
              unit_amount: unitAmountSatang,
              product_data: {
                name: product.name,
                images: product.imageUrl.startsWith("https://")
                  ? [product.imageUrl]
                  : undefined,
              },
            },
          };
        }),
        success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/checkout/cancel?order_id=${order.id}`,
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { stripeSessionId: checkoutSession.id },
      });

      if (!checkoutSession.url) {
        throw new Error("Stripe Checkout Session did not return a URL");
      }

      return NextResponse.json({
        url: checkoutSession.url,
        orderId: order.id,
      });
    } catch (stripeError) {
      // Cancel the PENDING order if Stripe session creation fails
      await prisma.order
        .update({
          where: { id: order.id },
          data: { status: OrderStatus.CANCELLED },
        })
        .catch(() => {});

      console.error("Failed to create Stripe Checkout Session:", stripeError);
      return NextResponse.json(
        {
          error:
            "ไม่สามารถเชื่อมต่อระบบชำระเงิน Stripe ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
        },
        { status: 502 }
      );
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการชำระเงิน" },
        { status: error.statusCode }
      );
    }

    console.error("Checkout API error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
