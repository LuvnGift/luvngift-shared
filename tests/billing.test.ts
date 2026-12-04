import {
  COUNTRIES,
  countryName,
  getUserCurrency,
  hasBillingAddress,
  isCountryCode,
  pricingCountry,
  toCountryCode,
  updateLocationSchema,
  updateProfileSchema,
} from '../src';

describe('COUNTRIES', () => {
  it('lists every ISO 3166-1 country once, by name', () => {
    expect(COUNTRIES).toHaveLength(249);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(249);
    const names = COUNTRIES.map((c) => c.name);
    expect([...names].sort((a, b) => a.localeCompare(b, 'en'))).toEqual(names);
  });

  it('names countries, and falls back to the code', () => {
    expect(countryName('DE')).toBe('Germany');
    expect(countryName('ZZ')).toBe('ZZ');
    expect(countryName(null)).toBe('');
  });

  it('does not accept the non-ISO UK as a stored code', () => {
    expect(isCountryCode('GB')).toBe(true);
    expect(isCountryCode('UK')).toBe(false);
  });
});

describe('toCountryCode', () => {
  it('accepts any country, in any case', () => {
    expect(toCountryCode('CA')).toBe('CA');
    expect(toCountryCode(' de ')).toBe('DE');
    expect(toCountryCode('ng')).toBe('NG');
  });

  it('reads the common non-ISO "UK" as GB', () => {
    expect(toCountryCode('UK')).toBe('GB');
  });

  it('returns null for an unknown code, or nothing', () => {
    expect(toCountryCode('ZZ')).toBeNull();
    expect(toCountryCode('XX')).toBeNull();
    expect(toCountryCode('')).toBeNull();
    expect(toCountryCode(null)).toBeNull();
  });
});

describe('hasBillingAddress', () => {
  const full = { buyerCountry: 'CA', billingStreet: '1 King St', billingCity: 'Toronto' };

  it('is true for a country, a street and a city', () => {
    expect(hasBillingAddress(full)).toBe(true);
  });

  it('accepts any country, not only those with their own currency', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'DE' })).toBe(true);
    expect(hasBillingAddress({ ...full, buyerCountry: 'NG' })).toBe(true);
  });

  it('is false when any of the three is missing or blank', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: null })).toBe(false);
    expect(hasBillingAddress({ ...full, billingStreet: '   ' })).toBe(false);
    expect(hasBillingAddress({ ...full, billingCity: undefined })).toBe(false);
  });

  it('is false for a code that is not a country', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'ZZ' })).toBe(false);
  });

  it('is false with no user', () => {
    expect(hasBillingAddress(null)).toBe(false);
  });
});

describe('pricingCountry', () => {
  it('uses the saved billing country over the IP guess', () => {
    expect(pricingCountry('GB', 'CA')).toBe('GB');
  });

  it('keeps a billing country without its own currency: it never falls back to the IP', () => {
    // A German billing address seen from a Canadian IP is charged US$, so shows US$.
    expect(pricingCountry('DE', 'CA')).toBe('DE');
    expect(getUserCurrency(pricingCountry('DE', 'CA'))).toBe('USD');
  });

  it('falls back to the IP guess while there is no billing country', () => {
    expect(pricingCountry(null, 'CA')).toBe('CA');
    expect(pricingCountry(undefined, 'gb')).toBe('GB');
  });

  it('gives the currency the buyer will be charged in', () => {
    expect(getUserCurrency(pricingCountry('CA', 'GB'))).toBe('CAD');
    expect(getUserCurrency(pricingCountry(null, 'GB'))).toBe('GBP');
    expect(getUserCurrency(pricingCountry(null, 'NG'))).toBe('USD');
    expect(getUserCurrency(pricingCountry(null, null))).toBe('USD');
  });
});

describe('billing country in the schemas', () => {
  const base = { billingStreet: '1 Main St', billingCity: 'Berlin' };

  it('accepts any country and stores it upper-cased', () => {
    const parsed = updateLocationSchema.parse({ ...base, buyerCountry: 'de' });
    expect(parsed.buyerCountry).toBe('DE');
  });

  it('still requires a province for Canada', () => {
    expect(updateLocationSchema.safeParse({ ...base, buyerCountry: 'CA' }).success).toBe(false);
    expect(updateLocationSchema.safeParse({ ...base, buyerCountry: 'CA', buyerProvince: 'ON' }).success)
      .toBe(true);
  });

  it('refuses an empty or unknown country', () => {
    const empty = updateLocationSchema.safeParse({ ...base, buyerCountry: '' });
    expect(empty.success).toBe(false);
    expect(empty.error?.issues[0].message).toBe('Country is required');
    expect(updateLocationSchema.safeParse({ ...base, buyerCountry: 'ZZ' }).success).toBe(false);
  });

  it('lets a profile update leave the country out', () => {
    expect(updateProfileSchema.safeParse({ firstName: 'Ada' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ buyerCountry: 'IE' }).success).toBe(true);
  });
});
