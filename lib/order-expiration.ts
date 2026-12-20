export const ORDER_PAYMENT_WINDOW_HOURS = 24;
export const ORDER_PAYMENT_WINDOW_MS =
  ORDER_PAYMENT_WINDOW_HOURS * 60 * 60 * 1000;

/**
 * Stripe Checkout requires `expires_at` to be between 30 minutes and 24 hours
 * in the future. We subtract a 60s safety buffer so clock skew never exceeds 24h.
 */
const STRIPE_MIN_EXPIRY_SECONDS = 31 * 60;
const STRIPE_MAX_EXPIRY_SECONDS = 24 * 60 * 60 - 60;

export function getOrderPaymentDeadline(createdAt: Date | string): Date {
  const created =
    typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  return new Date(created.getTime() + ORDER_PAYMENT_WINDOW_MS);
}

export function isOrderPaymentExpired(
  createdAt: Date | string,
  nowMs: number = Date.now()
): boolean {
  return nowMs >= getOrderPaymentDeadline(createdAt).getTime();
}

/**
 * Returns a valid Unix timestamp (in seconds) for Stripe `expires_at`
 * capped strictly within the order's 24-hour payment deadline.
 */
export function getStripeExpiresAt(
  createdAt: Date | string,
  nowMs: number = Date.now()
): number {
  const deadlineMs = getOrderPaymentDeadline(createdAt).getTime();
  const remainingSeconds = Math.floor((deadlineMs - nowMs) / 1000);
  const clampedSeconds = Math.min(
    Math.max(remainingSeconds, STRIPE_MIN_EXPIRY_SECONDS),
    STRIPE_MAX_EXPIRY_SECONDS
  );
  return Math.floor(nowMs / 1000) + clampedSeconds;
}
