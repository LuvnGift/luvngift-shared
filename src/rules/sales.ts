/**
 * Named bundle sales ("Black Friday: 20% off"). Admin creates a sale with one
 * percentage, an optional start and an end, and puts any number of bundles in
 * it. The API applies it at checkout; the apps show it with these same rules,
 * so the price on a card, on the bundle page and at checkout never disagree.
 *
 * Prices are US$ cents, like Bundle.price.
 */

export const SALE_PERCENT_MIN = 1;
export const SALE_PERCENT_MAX = 90;
/**
 * A bundle priced the legacy way has no cost breakdown, so the API cannot check
 * that a sale leaves it above cost. Those are capped here instead.
 */
export const LEGACY_SALE_PERCENT_MAX = 25;
export const SALE_NAME_MIN = 2;
export const SALE_NAME_MAX = 40;
/** The longest a sale may run. A permanent "sale" is a price, and should be published as one. */
export const SALE_MAX_DAYS = 90;
/** The most bundles one sale may hold (the whole catalogue, with room to spare). */
export const SALE_BUNDLES_MAX = 500;

export const SALE_STATUSES = ['SCHEDULED', 'ACTIVE', 'ENDED'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

type DateLike = Date | string;
const ms = (d: DateLike) => (d instanceof Date ? d.getTime() : Date.parse(d));

/** Active from `startsAt` (inclusive) until `endsAt` (exclusive). */
export function saleStatus(sale: { startsAt: DateLike; endsAt: DateLike }, now: DateLike = new Date()): SaleStatus {
  const t = ms(now);
  if (t < ms(sale.startsAt)) return 'SCHEDULED';
  return t < ms(sale.endsAt) ? 'ACTIVE' : 'ENDED';
}

/**
 * Is a sale embedded in a payload still running? Public payloads carry only a
 * sale that was active when they were built, but a cached page can outlive its
 * end, so the apps check the end again before showing it.
 */
export function isSaleLive(sale: { endsAt: DateLike } | null | undefined, now: DateLike = new Date()): boolean {
  return !!sale && ms(now) < ms(sale.endsAt);
}

/** The price after the sale, rounded to the nearest cent. */
export function salePrice(usdCents: number, percent: number): number {
  return Math.round((usdCents * (100 - percent)) / 100);
}

/** Why a sale's dates cannot be saved, or null. */
export function saleWindowProblem(
  window: { startsAt: DateLike; endsAt: DateLike },
  now: DateLike = new Date(),
): string | null {
  const start = ms(window.startsAt);
  const end = ms(window.endsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return 'Choose a valid start and end';
  if (end <= start) return 'The sale must end after it starts';
  if (end <= ms(now)) return 'The end must be in the future';
  if (end - start > SALE_MAX_DAYS * 86_400_000) return `A sale can run for at most ${SALE_MAX_DAYS} days`;
  return null;
}

/** Do two sales' windows overlap? A bundle may be in only one sale at any moment. */
export function windowsOverlap(
  a: { startsAt: DateLike; endsAt: DateLike },
  b: { startsAt: DateLike; endsAt: DateLike },
): boolean {
  return ms(a.startsAt) < ms(b.endsAt) && ms(b.startsAt) < ms(a.endsAt);
}

/** What customers see beside the price: "Black Friday · 20% off". */
export function saleBadge(sale: { name: string; percent: number }): string {
  return `${sale.name} · ${sale.percent}% off`;
}
