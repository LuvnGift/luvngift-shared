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

/**
 * Countries with no states, provinces or regions in their addresses. The
 * billing form does not show the field for them; everywhere else it is
 * required (user decision 2026-12-03).
 */
export const COUNTRIES_WITHOUT_REGIONS: readonly string[] = ['SG', 'MC', 'HK', 'VA'];

/** Countries where every address has a postal / ZIP code, so it is required. */
export const POSTAL_CODE_COUNTRIES: readonly string[] = ['CA', 'US', 'GB'];

/** True when a billing address in `country` must have a state / province / region. */
export function needsRegion(country: string | null | undefined): boolean {
  const code = toCountryCode(country);
  return code === null || !COUNTRIES_WITHOUT_REGIONS.includes(code);
}

/** True when a billing address in `country` must have a postal / ZIP code. */
export function needsPostalCode(country: string | null | undefined): boolean {
  const code = toCountryCode(country);
  return code !== null && POSTAL_CODE_COUNTRIES.includes(code);
}

/** The billing address as it sits on the user. */
export interface BillingFields {
  buyerCountry?: string | null;
  buyerProvince?: string | null;
  billingStreet?: string | null;
  billingCity?: string | null;
  billingPostalCode?: string | null;
}

/**
 * True when the account holds a complete billing address: a country, a street,
 * a city, a state / province / region (unless the country has none) and a
 * postal code where the country always has one. The same rule the billing form
 * enforces, so the API refuses an order exactly when checkout would ask.
 */
export function hasBillingAddress(user: BillingFields | null | undefined): boolean {
  if (!user) return false;
  const country = toCountryCode(user.buyerCountry);
  if (country === null) return false;
  return !!user.billingStreet?.trim()
    && !!user.billingCity?.trim()
    && (!needsRegion(country) || !!user.buyerProvince?.trim())
    && (!needsPostalCode(country) || !!user.billingPostalCode?.trim());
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
