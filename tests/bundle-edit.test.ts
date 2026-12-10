import { describe, expect, it } from 'vitest';
import {
  addOneOf,
  adminOrderListSchema,
  bundleEditChanges,
  availableIn,
  linesOf,
  maxQuantityFor,
  setLineQuantity,
  bundleEditRulesSchema,
  bundleQuoteSchema,
  createOrderSchema,
  editedBundleLinesSchema,
  isSameBundle,
  minimumEditedPrice,
} from '../src';

const RICE = 'ckrice00000000000000000001';
const OIL = 'ckoil000000000000000000001';

describe('isSameBundle', () => {
  const published = [{ customItemId: RICE, quantity: 2 }, { customItemId: OIL, quantity: 1 }];

  it('is the published bundle whatever the order of the lines', () => {
    expect(isSameBundle(published, [{ customItemId: OIL, quantity: 1 }, { customItemId: RICE, quantity: 2 }])).toBe(true);
  });

  it('is an edit once a quantity changes, an item goes or an item is added', () => {
    expect(isSameBundle(published, [{ customItemId: RICE, quantity: 3 }, { customItemId: OIL, quantity: 1 }])).toBe(false);
    expect(isSameBundle(published, [{ customItemId: RICE, quantity: 2 }])).toBe(false);
    expect(
      isSameBundle(published, [...published, { customItemId: 'ckother00000000000000000001', quantity: 1 }]),
    ).toBe(false);
  });

  it('never matches a legacy line with no catalogue item', () => {
    expect(isSameBundle([{ customItemId: null, quantity: 1 }], [{ customItemId: null, quantity: 1 }])).toBe(false);
  });
});

describe('minimumEditedPrice', () => {
  it('is the admin percentage of the published price, rounded up to the cent', () => {
    expect(minimumEditedPrice(113_55, 50)).toBe(56_78);
    expect(minimumEditedPrice(10_000, 0)).toBe(0);
    expect(minimumEditedPrice(10_000, 100)).toBe(10_000);
  });
});

describe('availableIn', () => {
  it('treats an empty list as nationwide', () => {
    expect(availableIn([], 'Lagos')).toBe(true);
    expect(availableIn(['Lagos'], 'Lagos')).toBe(true);
    expect(availableIn(['Lagos'], 'Kano')).toBe(false);
  });
});

describe('edited bundle schemas', () => {
  it('takes catalogue items and quantities, once each, at least one', () => {
    expect(editedBundleLinesSchema.safeParse([{ customItemId: RICE, quantity: 1 }]).success).toBe(true);
    expect(editedBundleLinesSchema.safeParse([]).success).toBe(false);
    expect(
      editedBundleLinesSchema.safeParse([{ customItemId: RICE, quantity: 1 }, { customItemId: RICE, quantity: 1 }]).success,
    ).toBe(false);
  });

  it('drops any customer-typed name: the text comes from the bundle or catalogue', () => {
    const parsed = bundleQuoteSchema.parse({ items: [{ customItemId: RICE, quantity: 1, name: 'Free rice' }] });
    expect(parsed.items[0]).toEqual({ customItemId: RICE, quantity: 1 });
  });

  it('orders need a bundle; an edit carries the price that was quoted', () => {
    const order = {
      recipientName: 'Ada Obi',
      recipientPhone: '08012345678',
      deliveryAddress: { street: '12 Allen Avenue', city: 'Ikeja', state: 'Lagos', country: 'Nigeria' },
    };
    expect(createOrderSchema.safeParse({ ...order, items: [{ customItemId: RICE, quantity: 1 }] }).success).toBe(false);
    const edited = createOrderSchema.safeParse({
      ...order,
      bundleId: 'ckbundle000000000000000001',
      items: [{ customItemId: RICE, quantity: 1 }],
      expectedBundlePrice: 99_00,
    });
    expect(edited.success).toBe(true);
  });

  it('bounds the admin limits', () => {
    expect(bundleEditRulesSchema.safeParse({ enabled: true, minPricePercent: 50, maxQuantity: 10 }).success).toBe(true);
    expect(bundleEditRulesSchema.safeParse({ enabled: true, minPricePercent: 101, maxQuantity: 10 }).success).toBe(false);
    expect(bundleEditRulesSchema.safeParse({ enabled: true, minPricePercent: 50, maxQuantity: 0 }).success).toBe(false);
  });
});

describe('editing lines', () => {
  const published = [
    { customItemId: RICE, quantity: 12 },
    { customItemId: OIL, quantity: 1 },
    { customItemId: null, quantity: 1 },
  ];

  it('starts from the published catalogue lines', () => {
    expect(linesOf(published)).toEqual([{ customItemId: RICE, quantity: 12 }, { customItemId: OIL, quantity: 1 }]);
  });

  it('caps at the admin limit, but never below what the bundle already holds', () => {
    expect(maxQuantityFor(published, RICE, 10)).toBe(12);
    expect(maxQuantityFor(published, 'ckwine00000000000000000001', 10)).toBe(10);
  });

  it('removes a line at zero, caps a quantity, and adds one at a time', () => {
    const lines = linesOf(published);
    expect(setLineQuantity(lines, OIL, 0, 10)).toEqual([{ customItemId: RICE, quantity: 12 }]);
    expect(setLineQuantity(lines, OIL, 99, 10)).toContainEqual({ customItemId: OIL, quantity: 10 });
    const twice = addOneOf(addOneOf(lines, 'ckwine00000000000000000001', 10), 'ckwine00000000000000000001', 10);
    expect(twice).toContainEqual({ customItemId: 'ckwine00000000000000000001', quantity: 2 });
  });
});

describe('bundleEditChanges', () => {
  const SUGAR = 'cksugar0000000000000000001';
  const published = [
    { customItemId: RICE, name: 'Rice', quantity: 1 },
    { customItemId: OIL, name: 'Power Oil', quantity: 2 },
  ];

  it('is empty for the published bundle, whatever the order', () => {
    expect(bundleEditChanges(published, [...published].reverse())).toEqual([]);
  });

  it('reports removals, quantity changes and additions', () => {
    const ordered = [
      { customItemId: OIL, name: 'Power Oil', quantity: 4 },
      { customItemId: SUGAR, name: 'Sugar', quantity: 1 },
    ];
    expect(bundleEditChanges(published, ordered)).toEqual([
      { kind: 'REMOVED', customItemId: RICE, name: 'Rice', from: 1, to: 0 },
      { kind: 'QUANTITY', customItemId: OIL, name: 'Power Oil', from: 2, to: 4 },
      { kind: 'ADDED', customItemId: SUGAR, name: 'Sugar', from: 0, to: 1 },
    ]);
  });

  it('never matches a line without a catalogue item', () => {
    const legacy = [{ customItemId: null, name: 'Card', quantity: 1 }];
    expect(bundleEditChanges(legacy, legacy).map((c) => c.kind)).toEqual(['REMOVED', 'ADDED']);
  });
});

describe('adminOrderListSchema customised filter', () => {
  it('accepts only "true"', () => {
    expect(adminOrderListSchema.parse({ customised: 'true' }).customised).toBe('true');
    expect(adminOrderListSchema.parse({}).customised).toBeUndefined();
    expect(() => adminOrderListSchema.parse({ customised: 'false' })).toThrow();
  });
});
