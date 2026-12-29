/**
 * The order message thread: customer ↔ admin, on any kind of order (user
 * decision 2026-12-29). Quotes are a separate, custom-only layer on top of it.
 *
 * The API enforces `orderMessagingBlock` on every post, from either side, and
 * sends its result with the conversation so web, mobile and admin show the
 * same reason without re-deriving it. The thread itself is readable in every
 * state.
 */

export type OrderKind = 'BUNDLE' | 'SUBSCRIPTION' | 'CUSTOM';

/** A cycle order is a subscription delivery; `quoteStatus` marks a custom request. */
export function orderKindOf(order: {
  subscriptionId?: string | null;
  quoteStatus?: string | null;
}): OrderKind {
  if (order.subscriptionId) return 'SUBSCRIPTION';
  return order.quoteStatus ? 'CUSTOM' : 'BUNDLE';
}

const CLOSED_STATUSES = new Set(['CANCELLED', 'REFUNDED']);

/**
 * Why a new message cannot be posted on this order, or null when it can.
 *
 * - A cancelled or refunded order is closed, whatever its kind.
 * - A custom request is messaged before payment: that is how it is clarified.
 * - A subscription cycle is always paid (Stripe Billing collects before the
 *   order exists, and a paid year's later deliveries have no payment row).
 * - A bundle order must be paid. An abandoned checkout goes to chat instead.
 *
 * Pass `paymentStatus`, not the payment object, like `vendorAssignmentBlock`.
 */
export function orderMessagingBlock(order: {
  status: string;
  subscriptionId?: string | null;
  quoteStatus?: string | null;
  paymentStatus?: string | null;
}): string | null {
  if (CLOSED_STATUSES.has(order.status)) {
    return 'This order is closed, so new messages cannot be sent.';
  }
  if (orderKindOf(order) !== 'BUNDLE') return null;
  if (order.paymentStatus !== 'SUCCEEDED') {
    return 'Messages open once this order has been paid.';
  }
  return null;
}
