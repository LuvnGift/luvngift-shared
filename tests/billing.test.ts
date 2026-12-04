import {
  CANADIAN_PROVINCES,
  US_STATES,
  regionLabel,
  regionOptions,
  COUNTRIES,
  countryName,
  getUserCurrency,
  hasBillingAddress,
  isCountryCode,
  needsPostalCode,
  needsRegion,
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

describe('needsRegion / needsPostalCode', () => {
  it('asks every country for a state / province except those with none', () => {
    expect(needsRegion('CA')).toBe(true);
    expect(needsRegion('DE')).toBe(true);
    expect(needsRegion('NG')).toBe(true);
    for (const c of ['SG', 'MC', 'HK', 'VA']) expect(needsRegion(c)).toBe(false);
  });

  it('requires a postal code in Canada, the US and the UK only', () => {
    for (const c of ['CA', 'US', 'GB', 'uk']) expect(needsPostalCode(c)).toBe(true);
    for (const c of ['DE', 'NG', 'HK', null]) expect(needsPostalCode(c)).toBe(false);
  });
});

describe('hasBillingAddress', () => {
  const full = {
    buyerCountry: 'CA',
    buyerProvince: 'ON',
    billingStreet: '1 King St',
    billingCity: 'Toronto',
    billingPostalCode: 'M5H 1A1',
  };

  it('is true for a complete address', () => {
    expect(hasBillingAddress(full)).toBe(true);
  });

  it('accepts any country, not only those with their own currency', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'DE', billingPostalCode: null })).toBe(true);
    expect(hasBillingAddress({ ...full, buyerCountry: 'NG', billingPostalCode: null })).toBe(true);
  });

  it('is false when the country, street or city is missing or blank', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: null })).toBe(false);
    expect(hasBillingAddress({ ...full, billingStreet: '   ' })).toBe(false);
    expect(hasBillingAddress({ ...full, billingCity: undefined })).toBe(false);
  });

  it('is false without a state / province, in any country that has them', () => {
    expect(hasBillingAddress({ ...full, buyerProvince: null })).toBe(false);
    expect(hasBillingAddress({ ...full, buyerCountry: 'DE', buyerProvince: ' ' })).toBe(false);
  });

  it('needs no state / province where the country has none', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'SG', buyerProvince: null, billingPostalCode: null }))
      .toBe(true);
  });

  it('needs a postal code in CA / US / GB, and not elsewhere', () => {
    expect(hasBillingAddress({ ...full, billingPostalCode: null })).toBe(false);
    expect(hasBillingAddress({ ...full, buyerCountry: 'GB', billingPostalCode: '' })).toBe(false);
    expect(hasBillingAddress({ ...full, buyerCountry: 'DE', billingPostalCode: null })).toBe(true);
  });

  it('is false for a code that is not a country, or no user', () => {
    expect(hasBillingAddress({ ...full, buyerCountry: 'ZZ' })).toBe(false);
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
  const base = { billingStreet: '1 Main St', billingCity: 'Berlin', buyerProvince: 'Berlin' };

  it('accepts any country and stores it upper-cased', () => {
    const parsed = updateLocationSchema.parse({ ...base, buyerCountry: 'de' });
    expect(parsed.buyerCountry).toBe('DE');
  });

  it('requires a postal code for Canada', () => {
    expect(updateLocationSchema.safeParse({ ...base, buyerCountry: 'CA', buyerProvince: 'ON' }).success).toBe(false);
    expect(
      updateLocationSchema.safeParse({ ...base, buyerCountry: 'CA', buyerProvince: 'ON', billingPostalCode: 'K2J 0A8' }).success,
    ).toBe(true);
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

describe('the full billing address', () => {
  const full = {
    buyerCountry: 'DE',
    buyerProvince: 'Baden-Württemberg',
    billingStreet: 'Königstraße 1',
    billingStreet2: 'Apt. 4B',
    billingCity: 'Stuttgart',
    billingPostalCode: '70173',
  };

  it('keeps every field, for any country', () => {
    expect(updateLocationSchema.parse(full)).toEqual(full);
  });

  it('accepts real region names: accents, apostrophes and dots', () => {
    for (const region of ["Côte-d'Or", 'St. Gallen', 'Île-de-France', 'County Durham']) {
      expect(updateLocationSchema.safeParse({ ...full, buyerProvince: region }).success).toBe(true);
    }
  });

  it('turns a blank optional field into null, so saving clears an old value', () => {
    const parsed = updateLocationSchema.parse({ ...full, billingStreet2: '  ', billingPostalCode: '' });
    expect(parsed).toMatchObject({ billingStreet2: null, billingPostalCode: null });
  });

  it('requires a state / province in every country that has them', () => {
    const blank = updateLocationSchema.safeParse({ ...full, buyerProvince: '' });
    expect(blank.success).toBe(false);
    expect(blank.error?.issues[0]).toMatchObject({ path: ['buyerProvince'], message: 'State / province is required' });
  });

  it('needs no state / province where the country has none', () => {
    const sg = updateLocationSchema.parse({ ...full, buyerCountry: 'SG', buyerProvince: '' });
    expect(sg.buyerProvince).toBeNull();
  });

  it('requires a postal code in the US and the UK, not in Germany', () => {
    for (const c of ['US', 'GB']) {
      const res = updateLocationSchema.safeParse({ ...full, buyerCountry: c, billingPostalCode: '' });
      expect(res.error?.issues[0]).toMatchObject({ path: ['billingPostalCode'] });
    }
    expect(updateLocationSchema.safeParse({ ...full, billingPostalCode: '' }).success).toBe(true);
  });

  it('leaves a field that was not sent alone', () => {
    const parsed = updateProfileSchema.parse({ billingCity: 'Bonn' });
    expect(parsed).not.toHaveProperty('billingPostalCode');
    expect(parsed).not.toHaveProperty('buyerProvince');
  });


  it('refuses characters a street line cannot contain', () => {
    expect(updateLocationSchema.safeParse({ ...full, billingStreet2: '<script>' }).success).toBe(false);
  });
});

describe('region lists', () => {
  it('lists the 13 Canadian provinces and territories and the 50 states plus DC', () => {
    expect(CANADIAN_PROVINCES).toHaveLength(13);
    expect(US_STATES).toHaveLength(51);
    expect(US_STATES.some((s) => s.code === 'DC')).toBe(true);
  });

  it('offers a list only for Canada and the US; elsewhere the region is typed', () => {
    expect(regionOptions('CA')).toBe(CANADIAN_PROVINCES);
    expect(regionOptions('US')).toBe(US_STATES);
    expect(regionOptions('GB')).toBeNull();
    expect(regionOptions('DE')).toBeNull();
  });

  it('names the field the way the country does', () => {
    expect(regionLabel('CA')).toBe('Province / Territory');
    expect(regionLabel('US')).toBe('State');
    expect(regionLabel('GB')).toBe('County');
    expect(regionLabel('DE')).toBe('State / province / region');
  });

  it('accepts every listed code as a billing province', () => {
    for (const { code } of [...CANADIAN_PROVINCES, ...US_STATES]) {
      const country = CANADIAN_PROVINCES.some((p) => p.code === code) ? 'CA' : 'US';
      const res = updateLocationSchema.safeParse({
        buyerCountry: country, buyerProvince: code, billingStreet: '1 Main St', billingCity: 'Town', billingPostalCode: '12345',
      });
      expect(res.success).toBe(true);
    }
  });
});
