import { isCountryCode } from '../constants/countries';

/**
 * Who pays from where. A buyer can bill from any country. Their billing
 * country decides the currency they are charged in: CA$ for Canada, £ for the
 * UK, US$ everywhere else (getUserCurrency). It is asked for at checkout (not
 * in a separate setup step) and saved to the account. Before it is known, the
 * country the visitor's IP address points to is used as a guess, for display
 * and to pre-fill the form, and never as a fact about the person.
 */

/**
 * A raw country code (a form value, an IP-geolocation header, a device region)
 * as an ISO 3166-1 alpha-2 code from COUNTRIES, or null. "UK" is not ISO but
 * is common enough to accept as GB.
 */
export function toCountryCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  const iso = code === 'UK' ? 'GB' : code;
  return isCountryCode(iso) ? iso : null;
}

/** The billing fields an order needs, as they sit on the user. */
export interface BillingFields {
  buyerCountry?: string | null;
  billingStreet?: string | null;
  billingCity?: string | null;
}

/**
 * True when the account holds enough of a billing address to place an order:
 * a country, a street and a city. The API refuses an order without it;
 * checkout asks for it only when this is false.
 */
export function hasBillingAddress(user: BillingFields | null | undefined): boolean {
  if (!user) return false;
  return toCountryCode(user.buyerCountry) !== null
    && !!user.billingStreet?.trim()
    && !!user.billingCity?.trim();
}

/**
 * The country whose currency prices are shown in. A saved billing country
 * always wins, whatever it is, because it is what the buyer is charged in; the
 * IP guess only fills in while there is none (signed out, or before the first
 * checkout). Pass the result to getUserCurrency.
 */
export function pricingCountry(
  billingCountry: string | null | undefined,
  ipCountry: string | null | undefined,
): string | null {
  return toCountryCode(billingCountry) ?? toCountryCode(ipCountry);
}
