import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  cancelExpiredOrder,
  fulfillPaidOrder,
} from "@/lib/services/order-fulfillment";
import { getStripe } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook secret is not configured" },
      { status: 500 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  // Must read raw body text so Stripe signature verification matches exact bytes
  const rawBody = await request.text();

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid Stripe signature";
    console.error("[Stripe Webhook] Signature verification failed:", message);
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        // Only fulfill when payment is confirmed paid
        if (session.payment_status !== "paid") {
          return NextResponse.json({
            received: true,
            status: "payment_not_paid",
          });
        }

        const result = await fulfillPaidOrder({
          orderId: session.metadata?.orderId ?? session.client_reference_id,
          stripeSessionId: session.id,
        });

        return NextResponse.json({
          received: true,
          outcome: result.outcome,
        });
      }

      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await cancelExpiredOrder({
          orderId: session.metadata?.orderId ?? session.client_reference_id,
          stripeSessionId: session.id,
        });

        return NextResponse.json({
          received: true,
          outcome: "expired_cancelled",
        });
      }

      default:
        return NextResponse.json({ received: true, ignored: event.type });
    }
  } catch (error) {
    console.error("[Stripe Webhook] Handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}
