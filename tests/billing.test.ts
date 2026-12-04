import {
  BUYER_COUNTRIES,
  hasBillingAddress,
  pricingCountry,
  toBuyerCountry,
  updateLocationSchema,
  getUserCurrency,
} from '../src';

describe('toBuyerCountry', () => {
  it('accepts the countries we take payment from, in any case', () => {
    expect(toBuyerCountry('CA')).toBe('CA');
    expect(toBuyerCountry(' us ')).toBe('US');
    expect(toBuyerCountry('gb')).toBe('GB');
  });

  it('reads the common non-ISO "UK" as GB', () => {
    expect(toBuyerCountry('UK')).toBe('GB');
  });

  it('returns null for anywhere else, or nothing', () => {
    expect(toBuyerCountry('NG')).toBeNull();
    expect(toBuyerCountry('DE')).toBeNull();
    expect(toBuyerCountry('')).toBeNull();
    expect(toBuyerCountry(null)).toBeNull();
    expect(toBuyerCountry(undefined)).toBeNull();
  });
});

describe('hasBillingAddress', () => {
  const full = { buyerCountry: 'CA', billingStreet: '1 King St', billingCity: 'Toronto' };

  it('is true for a country we take payment from, a street and a city', () => {
    expect(hasBillingAddress(full)).toBe(true);
  });

  it('is false when any of the three is missing or blank', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: null })).toBe(false);
    expect(hasBillingAddress({ ...full, billingStreet: '   ' })).toBe(false);
    expect(hasBillingAddress({ ...full, billingCity: undefined })).toBe(false);
  });

  it('is false for a country we do not take payment from', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'NG' })).toBe(false);
  });

  it('is false with no user', () => {
    expect(hasBillingAddress(null)).toBe(false);
    expect(hasBillingAddress(undefined)).toBe(false);
  });
});

describe('pricingCountry', () => {
  it('uses the saved billing country over the IP guess', () => {
    expect(pricingCountry('GB', 'CA')).toBe('GB');
  });

  it('falls back to the IP guess while there is no billing country', () => {
    expect(pricingCountry(null, 'CA')).toBe('CA');
    expect(pricingCountry(undefined, 'gb')).toBe('GB');
  });

  it('ignores an IP country we do not take payment from', () => {
    expect(pricingCountry(null, 'NG')).toBeNull();
    expect(getUserCurrency(pricingCountry(null, 'NG'))).toBe('USD');
  });

  it('gives the currency the buyer will be charged in', () => {
    expect(getUserCurrency(pricingCountry('CA', 'GB'))).toBe('CAD');
    expect(getUserCurrency(pricingCountry(null, 'GB'))).toBe('GBP');
  });
});

describe('updateLocationSchema country list', () => {
  const base = { billingStreet: '1 Main St', billingCity: 'Boston' };

  it('accepts every buyer country', () => {
    for (const c of BUYER_COUNTRIES) {
      const province = c === 'CA' ? { buyerProvince: 'ON' } : {};
      expect(updateLocationSchema.safeParse({ ...base, ...province, buyerCountry: c }).success)
        .toBe(true);
    }
  });

  it('refuses any other country', () => {
    expect(updateLocationSchema.safeParse({ ...base, buyerCountry: 'NG' }).success).toBe(false);
  });
});
