import { describe, expect, it } from 'vitest';
import {
  BUNDLE_LINE_QUANTITY_MAX,
  adminCreateBundleSchema,
  bundleLinesSchema,
  bundlePricingSchema,
} from '../src';

const RICE = 'ckrice00000000000000000001';
const OIL = 'ckoil000000000000000000001';

const bundle = {
  occasionId: 'occ_1',
  name: 'Detty December',
  description: 'A festive hamper for the season.',
  estimatedDeliveryDays: 7,
  images: ['https://example.com/a.jpg'],
  items: [{ customItemId: RICE, quantity: 2 }],
  packagingNgn: 500_000,
  platformPercent: 25,
};

describe('bundleLinesSchema', () => {
  it('accepts catalogue lines, with an optional display name and note', () => {
    const parsed = bundleLinesSchema.parse([
      { customItemId: RICE, quantity: 2 },
      { customItemId: OIL, quantity: 1, name: 'Groundnut oil', description: '1 litre' },
    ]);
    expect(parsed).toHaveLength(2);
  });

  it('refuses a free-text line with no catalogue item', () => {
    expect(bundleLinesSchema.safeParse([{ name: 'Rice', quantity: 1 }]).success).toBe(false);
  });

  it('refuses the same catalogue item twice', () => {
    const result = bundleLinesSchema.safeParse([
      { customItemId: RICE, quantity: 1 },
      { customItemId: RICE, quantity: 2 },
    ]);
    expect(result.success).toBe(false);
  });

  it('refuses an empty bundle and a quantity over the cap', () => {
    expect(bundleLinesSchema.safeParse([]).success).toBe(false);
    expect(
      bundleLinesSchema.safeParse([{ customItemId: RICE, quantity: BUNDLE_LINE_QUANTITY_MAX + 1 }]).success,
    ).toBe(false);
  });
});

describe('adminCreateBundleSchema', () => {
  it('takes catalogue lines and the cost stack, and no goods cost', () => {
    const parsed = adminCreateBundleSchema.parse({ ...bundle, sourcingNgn: 999 });
    expect(parsed.items[0].customItemId).toBe(RICE);
    // The goods cost is worked out from the lines, so a typed one is dropped.
    expect('sourcingNgn' in parsed).toBe(false);
  });

  it('refuses free-text items', () => {
    const result = adminCreateBundleSchema.safeParse({ ...bundle, items: [{ name: 'Rice', quantity: 1 }] });
    expect(result.success).toBe(false);
  });
});

describe('bundlePricingSchema', () => {
  it('accepts lines for a bundle not yet saved, or a goods cost for a legacy one', () => {
    expect(bundlePricingSchema.safeParse({ packagingNgn: 0, platformPercent: 20, items: bundle.items }).success).toBe(true);
    expect(bundlePricingSchema.safeParse({ packagingNgn: 0, platformPercent: 20, sourcingNgn: 1000 }).success).toBe(true);
    expect(bundlePricingSchema.safeParse({ packagingNgn: 0, platformPercent: 20 }).success).toBe(true);
  });
});
