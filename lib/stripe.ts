import "server-only";

import Stripe from "stripe";

const globalForStripe = globalThis as unknown as {
  stripe: Stripe | undefined;
};

export function getStripe(): Stripe {
  if (globalForStripe.stripe) {
    return globalForStripe.stripe;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY environment variable is not set");
  }

  const client = new Stripe(secretKey, {
    typescript: true,
  });

  if (process.env.NODE_ENV !== "production") {
    globalForStripe.stripe = client;
  }

  return client;
}

export function getAppUrl(fallbackOrigin?: string): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL;
  const raw = configured || fallbackOrigin || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
