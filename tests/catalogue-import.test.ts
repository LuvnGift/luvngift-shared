import { describe, expect, it } from 'vitest';
import {
  CATALOGUE_IMPORT_MAX_ROWS,
  CATALOGUE_ITEM_COST_MAX,
  KOBO_STORED_MAX,
  catalogueImportQuerySchema,
  catalogueImportSchema,
  catalogueMatchKey,
  createItemSchema,
  multipleUnitsWarning,
} from '../src';

const row = (over: Record<string, unknown> = {}) => ({
  rowNumber: 2,
  name: 'Rice',
  description: '5kg bag',
  category: 'Grains',
  price: 850_000,
  availableStates: ['Lagos'],
  isActive: true,
  ...over,
});

describe('catalogueImportSchema', () => {
  it('accepts a well-formed row', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row()] }).success).toBe(true);
  });

  it('accepts an empty state list (nationwide) and no description', () => {
    const r = row({ availableStates: [], description: undefined });
    expect(catalogueImportSchema.safeParse({ rows: [r] }).success).toBe(true);
  });

  it('refuses a state that is not one of ours', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row({ availableStates: ['Lagoss'] })] }).success).toBe(false);
  });

  it('allows costs above ₦1m up to the cap, and refuses past it', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row({ price: 5_000_000_00 })] }).success).toBe(true);
    expect(catalogueImportSchema.safeParse({ rows: [row({ price: CATALOGUE_ITEM_COST_MAX })] }).success).toBe(true);
    expect(catalogueImportSchema.safeParse({ rows: [row({ price: CATALOGUE_ITEM_COST_MAX + 1 })] }).success).toBe(false);
  });

  it('keeps the item cap under what a database column holds', () => {
    expect(CATALOGUE_ITEM_COST_MAX * 2).toBeLessThan(KOBO_STORED_MAX);
  });

  it('refuses a zero or fractional cost', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row({ price: 0 })] }).success).toBe(false);
    expect(catalogueImportSchema.safeParse({ rows: [row({ price: 10.5 })] }).success).toBe(false);
  });

  it('refuses an ID the catalogue could not have given out', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row({ id: 'not an id' })] }).success).toBe(false);
  });

  it('refuses the same row number twice, no rows, and too many rows', () => {
    expect(catalogueImportSchema.safeParse({ rows: [row(), row()] }).success).toBe(false);
    expect(catalogueImportSchema.safeParse({ rows: [] }).success).toBe(false);
    const many = Array.from({ length: CATALOGUE_IMPORT_MAX_ROWS + 1 }, (_, i) => row({ rowNumber: i + 2 }));
    expect(catalogueImportSchema.safeParse({ rows: many }).success).toBe(false);
  });
});

describe('catalogueImportQuerySchema', () => {
  it('previews unless told otherwise', () => {
    expect(catalogueImportQuerySchema.parse({}).dryRun).toBe(true);
    expect(catalogueImportQuerySchema.parse({ dryRun: 'true' }).dryRun).toBe(true);
    expect(catalogueImportQuerySchema.parse({ dryRun: 'false' }).dryRun).toBe(false);
  });

  it('refuses anything but true or false', () => {
    expect(catalogueImportQuerySchema.safeParse({ dryRun: 'yes' }).success).toBe(false);
  });
});

describe('catalogueMatchKey', () => {
  it('tells sizes apart by description', () => {
    expect(catalogueMatchKey('Rice', '5kg')).not.toBe(catalogueMatchKey('Rice', '10kg'));
  });

  it('ignores case and extra spaces', () => {
    expect(catalogueMatchKey('  Bag of  Rice ', '5KG   bag')).toBe(catalogueMatchKey('bag of rice', '5kg bag'));
  });

  it('treats a missing and an empty description alike', () => {
    expect(catalogueMatchKey('Rice', null)).toBe(catalogueMatchKey('Rice', ''));
    expect(catalogueMatchKey('Rice')).toBe(catalogueMatchKey('Rice', '   '));
  });
});

describe('createItemSchema states', () => {
  const item = { name: 'Rice', price: 100, categoryId: 'cat' };

  it('accepts our state names', () => {
    expect(createItemSchema.safeParse({ ...item, availableStates: ['Lagos', 'FCT'] }).success).toBe(true);
  });

  it('refuses a misspelt state, which would hide the item from that state', () => {
    expect(createItemSchema.safeParse({ ...item, availableStates: ['lagos'] }).success).toBe(false);
  });
});

describe('multipleUnitsWarning', () => {
  it.each([
    ['Titus Sardines', '3 × 125g tins', '3 × 1'],
    ['Three Crowns Milk', '2x750g family packs', '2x7'],
    ['McVitie’s Digestive', '2 packs', '2 packs'],
    ['Sweet Corn & Green Peas', '4-can set', '4-can'],
    ['Sweet Corn & Green Peas (2 cans each)', '', '2 cans'],
    ['Parboiled rice', '15kg (3 × 5kg bags)', '3 × 5'],
    ['Malt', '12 bottles', '12 bottles'],
  ])('warns on %s / %s', (name, description, part) => {
    expect(multipleUnitsWarning(name, description)).toContain(`"${part}`);
  });

  it.each([
    ['Rice', '5kg bag'],
    ['Power Oil', '1.4L bottle'],
    ['Birthday cake', '8-inch'],
    ['Ankara fabric', '6 yards'],
    ['Pasta dinner kit', 'Serves 2'],
    ['Malt', 'Carton of 12 bottles'],
    ['Oraimo Power Bank (20,000mAh, 22.5W Fast Charge)', ''],
    ['Apple iPhone 15 (128GB, Brand New)', null],
    ['Luxury roses (24 stems)', 'Bouquet'],
    ['Hijab set (2 premium scarves)', 'Set'],
  ])('stays quiet on one unit: %s / %s', (name, description) => {
    expect(multipleUnitsWarning(name, description)).toBeNull();
  });

  it('checks the description first, then the name', () => {
    expect(multipleUnitsWarning('Sardines (3 tins)', '2 packs')).toContain('"2 packs"');
  });
});
