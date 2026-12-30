/**
 * Customers can edit a catalogue-built bundle: remove items, add items from
 * the catalogue, change quantities. The edited bundle is priced like admin
 * prices one (the cost stack on the catalogue cost of its lines, at today's
 * rate) and that price applies to that order only; the bundle's published
 * price never changes. An unedited bundle always costs its published price.
 *
 * Pure rules, shared by the API (which enforces them) and the apps (which
 * preview them).
 */

/** Most different catalogue items one bundle may hold, and most of one item. */
export const BUNDLE_LINES_MAX = 50;
export const BUNDLE_LINE_QUANTITY_MAX = 50;

/** The admin-set limits on editing (Admin → Settings). */
export interface BundleEditRules {
  /** Off: no bundle can be edited; every bundle sells as published. */
  enabled: boolean;
  /** An edited bundle may not cost less than this % of the published price. */
  minPricePercent: number;
  /** Most of any one item a customer may put in an edited bundle. */
  maxQuantity: number;
}

export const BUNDLE_EDIT_RULE_DEFAULTS: BundleEditRules = {
  enabled: true,
  minPricePercent: 50,
  maxQuantity: 10,
};

export interface BundleLineRef {
  customItemId?: string | null;
  quantity: number;
}

/** Same items in the same quantities, in any order: the published bundle, unedited. */
export function isSameBundle(original: BundleLineRef[], edited: BundleLineRef[]): boolean {
  if (original.length !== edited.length) return false;
  const want = new Map(original.map((l) => [l.customItemId, l.quantity]));
  return edited.every((l) => !!l.customItemId && want.get(l.customItemId) === l.quantity);
}

/** A line of a customer's edit: a catalogue item and how many. */
export interface EditLine {
  customItemId: string;
  quantity: number;
}

/** The published bundle's lines, as an edit starts from them (free-text lines have no item). */
export function linesOf(items: BundleLineRef[]): EditLine[] {
  return items
    .filter((i): i is EditLine => i.customItemId !== null && i.customItemId !== undefined)
    .map((i) => ({ customItemId: i.customItemId, quantity: i.quantity }));
}

/**
 * The most of one item a customer may choose: the admin limit, or what the
 * published bundle already holds if that is more (the API enforces the same).
 */
export function maxQuantityFor(published: BundleLineRef[], customItemId: string, maxQuantity: number): number {
  const held = published.find((i) => i.customItemId === customItemId)?.quantity ?? 0;
  return Math.max(maxQuantity, held);
}

/** Sets a line's quantity; below 1 removes it. Capped at `max`. */
export function setLineQuantity<T extends EditLine>(lines: T[], customItemId: string, quantity: number, max: number): T[] {
  if (quantity < 1) return lines.filter((l) => l.customItemId !== customItemId);
  return lines.map((l) => (l.customItemId === customItemId ? { ...l, quantity: Math.min(quantity, max) } : l));
}

/** Adds one of an item, or one more if it is already there. */
export function addOneOf(lines: EditLine[], customItemId: string, max: number): EditLine[] {
  const line = lines.find((l) => l.customItemId === customItemId);
  return line
    ? setLineQuantity(lines, customItemId, line.quantity + 1, max)
    : [...lines, { customItemId, quantity: 1 }];
}

/** The lowest price an edited bundle may have, in the published price's unit (rounded up). */
export function minimumEditedPrice(publishedPrice: number, minPricePercent: number): number {
  return Math.ceil((publishedPrice * minPricePercent) / 100);
}

/** Can an item restricted to `availableStates` be delivered in `state`? Empty = nationwide. */
export function availableIn(availableStates: string[], state: string): boolean {
  return availableStates.length === 0 || availableStates.includes(state);
}

/** What an edited bundle costs, as the API quotes it. Prices are US$ cents, like Bundle.price. */
export interface BundleQuote {
  /** False when the lines are the published bundle: the published price applies. */
  edited: boolean;
  /** What the customer pays: the sale price while a sale runs. */
  usdCents: number;
  /** The price before any sale (equal to `usdCents` with no sale). */
  listUsdCents: number;
  /** The sale applied, or null. */
  sale: { name: string; percent: number; endsAt: string } | null;
  /** The floor from the admin setting; an edit priced below it is refused. */
  minimumUsdCents: number;
  belowMinimum: boolean;
  /** Lines whose item cannot be delivered to the given state (empty without a state). */
  unavailableItemIds: string[];
}

// ─── Customised orders (admin) ───────────────────────────────────────────────

/**
 * One line of a bundle as an edited order records it. The published lines are
 * saved WITH the order, because the bundle itself may be changed later.
 */
export interface BundleSnapshotLine {
  customItemId: string | null;
  name: string;
  quantity: number;
}

export type BundleEditChangeKind = 'ADDED' | 'REMOVED' | 'QUANTITY';

/** One difference between the published bundle and what the customer ordered. */
export interface BundleEditChange {
  kind: BundleEditChangeKind;
  customItemId: string | null;
  name: string;
  /** Quantity in the published bundle (0 when ADDED). */
  from: number;
  /** Quantity ordered (0 when REMOVED). */
  to: number;
}

/**
 * What the customer changed: removals and quantity changes in the published
 * bundle's order, then additions in the order's order. Lines are matched by
 * catalogue item; a line without one never matches (it shows as removed or added).
 */
export function bundleEditChanges(
  published: BundleSnapshotLine[],
  ordered: BundleSnapshotLine[],
): BundleEditChange[] {
  const byId = new Map(ordered.filter((l) => l.customItemId).map((l) => [l.customItemId, l]));
  const publishedIds = new Set(published.map((l) => l.customItemId).filter(Boolean));
  const change = (kind: BundleEditChangeKind, l: BundleSnapshotLine, from: number, to: number) =>
    ({ kind, customItemId: l.customItemId, name: l.name, from, to });
  const changes: BundleEditChange[] = [];
  for (const p of published) {
    const o = p.customItemId ? byId.get(p.customItemId) : undefined;
    if (!o) changes.push(change('REMOVED', p, p.quantity, 0));
    else if (o.quantity !== p.quantity) changes.push(change('QUANTITY', p, p.quantity, o.quantity));
  }
  for (const o of ordered) {
    if (!o.customItemId || !publishedIds.has(o.customItemId)) {
      changes.push(change('ADDED', o, 0, o.quantity));
    }
  }
  return changes;
}

/**
 * A customised order, as admin reads it (order panel). Prices are US$ cents,
 * like Bundle.price; goods are kobo. `null` on the order = not customised.
 */
export interface OrderBundleEditSummary {
  /** The bundle's published price when the order was placed. */
  publishedUsdCents: number;
  /** What the customer's edit cost. */
  editedUsdCents: number;
  /** Null for a bundle with no recorded goods cost. */
  publishedGoodsNgn: number | null;
  editedGoodsNgn: number;
  changes: BundleEditChange[];
  createdAt: string;
}

/** A catalogue item a customer can add to a bundle. Never carries a cost. */
export interface EditableItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  /** Empty = available everywhere. */
  availableStates: string[];
}

/** What the bundle editor loads: the limits and the items that can be added. */
export interface BundleEditCatalogue {
  maxQuantity: number;
  items: EditableItem[];
}
