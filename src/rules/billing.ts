/**
 * Who pays from where. A buyer's billing country decides the currency they are
 * charged in, so it is asked for at checkout (not in a separate setup step)
 * and saved to the account. Before it is known, the country the visitor's IP
 * address points to is used as a guess, for display and to pre-fill the form,
 * and never as a fact about the person.
 */

/** Countries we take payment from (ISO 3166-1 alpha-2). */
export const BUYER_COUNTRIES = ['CA', 'US', 'GB'] as const;
export type BuyerCountry = (typeof BUYER_COUNTRIES)[number];

/**
 * A raw country code (an IP-geolocation header, a device region) as one we
 * take payment from, or null. "UK" is not ISO but is common enough to accept.
 */
export function toBuyerCountry(raw: string | null | undefined): BuyerCountry | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  const iso = code === 'UK' ? 'GB' : code;
  return (BUYER_COUNTRIES as readonly string[]).includes(iso) ? (iso as BuyerCountry) : null;
}

/** The billing fields an order needs, as they sit on the user. */
export interface BillingFields {
  buyerCountry?: string | null;
  billingStreet?: string | null;
  billingCity?: string | null;
}

/**
 * True when the account holds enough of a billing address to place an order:
 * a country we take payment from, a street and a city. The API refuses an
 * order without it; checkout asks for it only when this is false.
 */
export function hasBillingAddress(user: BillingFields | null | undefined): boolean {
  if (!user) return false;
  return toBuyerCountry(user.buyerCountry) !== null
    && !!user.billingStreet?.trim()
    && !!user.billingCity?.trim();
}

/**
 * The country whose currency prices are shown in. A saved billing country
 * always wins, because it is what the buyer is charged in; the IP guess only
 * fills in while there is none (signed out, or before the first checkout).
 */
export function pricingCountry(
  billingCountry: string | null | undefined,
  ipCountry: string | null | undefined,
): BuyerCountry | null {
  return toBuyerCountry(billingCountry) ?? toBuyerCountry(ipCountry);
}
