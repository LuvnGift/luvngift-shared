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
