/**
 * Delivery promises are always a range, never a single day. A bundle's
 * `estimatedDeliveryDays` is the lead time; `deliveryWindowDays` widens it.
 * The site and the app word the same promise the same way from here.
 *
 * `deliveryWindowDays` arrives EMBEDDED in the bundle/occasion payload: never
 * fetch it separately from a page (catalogue routes are prerendered).
 */

/** Relative form for catalogue pages: "7–12 days". */
export function formatDeliveryRange(leadDays: number, windowDays = 0): string {
  if (!Number.isFinite(leadDays) || leadDays <= 0) return 'Delivery time varies';
  const end = leadDays + Math.max(0, windowDays);
  return end > leadDays ? `${leadDays}–${end} days` : `${leadDays} days`;
}

/** Absolute form for a placed order: "12–17 August". */
export function formatDeliveryDates(from: string | Date, windowDays: number): string {
  const start = new Date(from);
  if (Number.isNaN(start.getTime())) return '';
  const end = new Date(start);
  end.setDate(end.getDate() + Math.max(0, windowDays));

  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const endLabel = end.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const startLabel = start.toLocaleDateString('en-GB', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'long' });
  return `${startLabel}–${endLabel}`;
}

/** "12–17 August" from the two days an order records. */
export function formatDeliveryWindow(from: string | Date, to: string | Date): string {
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';
  const opts = { timeZone: 'UTC' } as const;
  const endLabel = end.toLocaleDateString('en-GB', { ...opts, day: 'numeric', month: 'long' });
  if (end.toISOString().slice(0, 10) <= start.toISOString().slice(0, 10)) return endLabel;
  const sameMonth = start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear();
  const startLabel = start.toLocaleDateString('en-GB', sameMonth ? { ...opts, day: 'numeric' } : { ...opts, day: 'numeric', month: 'long' });
  return `${startLabel}–${endLabel}`;
}

export interface OrderDeliveryDates {
  preferredDeliveryDate?: string | Date | null;
  deliveryWindowFrom?: string | Date | null;
  deliveryWindowTo?: string | Date | null;
}

/**
 * What an order was promised, for the buyer, the partner and admin alike.
 * The buyer's own date when they chose one (`chosen`); otherwise the window
 * recorded at checkout. Null when neither exists (custom gift with no date).
 */
export function promisedDelivery(
  o: OrderDeliveryDates,
): { kind: 'CHOSEN'; label: string } | { kind: 'WINDOW'; label: string } | null {
  if (o.preferredDeliveryDate) {
    const d = new Date(o.preferredDeliveryDate);
    if (!Number.isNaN(d.getTime())) {
      return { kind: 'CHOSEN', label: d.toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }) };
    }
  }
  if (o.deliveryWindowFrom && o.deliveryWindowTo) {
    const label = formatDeliveryWindow(o.deliveryWindowFrom, o.deliveryWindowTo);
    if (label) return { kind: 'WINDOW', label };
  }
  return null;
}

/**
 * Where a delivery photo came from. ADMIN-ONLY: never shown to the buyer or
 * the partner. CAMERA / GALLERY are what the partner's link reports (the
 * phone's own picker, so it is a signal, not proof: a crafted request could
 * lie). A GALLERY photo could be an old one and deserves a look. ADMIN is a
 * photo uploaded from the order panel.
 */
export const DELIVERY_PROOF_SOURCES = ['CAMERA', 'GALLERY', 'ADMIN'] as const;
export type DeliveryProofSource = (typeof DELIVERY_PROOF_SOURCES)[number];
/** What the partner's link may send. ADMIN is set by the server only. */
export const PARTNER_PROOF_SOURCES = ['CAMERA', 'GALLERY'] as const satisfies readonly DeliveryProofSource[];
export type PartnerProofSource = (typeof PARTNER_PROOF_SOURCES)[number];

export const DELIVERY_PROOF_SOURCE_LABEL: Record<DeliveryProofSource, string> = {
  CAMERA: 'Taken with the camera',
  GALLERY: 'Chosen from the gallery: check it is from this delivery',
  ADMIN: 'Uploaded by admin',
};

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DeliveryDueInput {
  /** When the order was paid or created (the promise runs from here). */
  placedAt: string | Date;
  /** The buyer's chosen date, when there is one. It replaces the window. */
  preferredDeliveryDate?: string | Date | null;
  /**
   * The last day of the window promised when the order was placed
   * (`Order.deliveryWindowTo`). Wins over re-deriving it from today's
   * settings, which may have changed since.
   */
  deliveryWindowTo?: string | Date | null;
  leadDays: number;
  windowDays: number;
}

const validDate = (v: string | Date | null | undefined): Date | null => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * The last day a delivery was promised for: the buyer's chosen date, else the
 * end of the window recorded on the order, else the window re-derived from
 * today's settings (placed + lead + window). End of that day, so an order due
 * "today" is not overdue until tomorrow.
 */
export function deliveryDueBy(input: DeliveryDueInput): Date | null {
  const base = validDate(input.preferredDeliveryDate) ?? validDate(input.deliveryWindowTo);
  let due: Date;
  if (base) {
    due = new Date(base);
  } else {
    const placed = new Date(input.placedAt);
    if (Number.isNaN(placed.getTime())) return null;
    const days = Math.max(0, input.leadDays) + Math.max(0, input.windowDays);
    due = new Date(placed.getTime() + days * DAY_MS);
  }
  due.setUTCHours(23, 59, 59, 999);
  return due;
}

export function isDeliveryOverdue(dueBy: Date | null, now: Date = new Date()): boolean {
  return dueBy !== null && now.getTime() > dueBy.getTime();
}
