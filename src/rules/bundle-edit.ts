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
  usdCents: number;
  /** The floor from the admin setting; an edit priced below it is refused. */
  minimumUsdCents: number;
  belowMinimum: boolean;
  /** Lines whose item cannot be delivered to the given state (empty without a state). */
  unavailableItemIds: string[];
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
