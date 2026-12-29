import { describe, it, expect } from 'vitest';
import {
  saleStatus,
  isSaleLive,
  salePrice,
  saleWindowProblem,
  windowsOverlap,
  saleBadge,
  createSaleSchema,
  updateSaleSchema,
  setSaleBundlesSchema,
  SALE_MAX_DAYS,
} from '../src';

const at = (iso: string) => new Date(iso);
const sale = { startsAt: '2026-11-27T05:00:00.000Z', endsAt: '2026-11-30T05:00:00.000Z' };

describe('saleStatus', () => {
  it('runs from the start (inclusive) to the end (exclusive)', () => {
    expect(saleStatus(sale, at('2026-11-27T04:59:59.999Z'))).toBe('SCHEDULED');
    expect(saleStatus(sale, at('2026-11-27T05:00:00.000Z'))).toBe('ACTIVE');
    expect(saleStatus(sale, at('2026-11-30T04:59:59.999Z'))).toBe('ACTIVE');
    expect(saleStatus(sale, at('2026-11-30T05:00:00.000Z'))).toBe('ENDED');
  });

  it('takes Dates as well as ISO strings', () => {
    expect(saleStatus({ startsAt: at(sale.startsAt), endsAt: at(sale.endsAt) }, '2026-11-28T00:00:00Z')).toBe('ACTIVE');
  });
});

describe('isSaleLive', () => {
  it('hides a sale a cached page has outlived', () => {
    expect(isSaleLive({ endsAt: sale.endsAt }, at('2026-11-29T00:00:00Z'))).toBe(true);
    expect(isSaleLive({ endsAt: sale.endsAt }, at('2026-11-30T05:00:00Z'))).toBe(false);
    expect(isSaleLive(null)).toBe(false);
    expect(isSaleLive(undefined)).toBe(false);
  });
});

describe('salePrice', () => {
  it('takes the percent off and rounds to the nearest cent', () => {
    expect(salePrice(10_000, 20)).toBe(8_000);
    expect(salePrice(4_266, 15)).toBe(3_626); // 3626.1
    expect(salePrice(999, 50)).toBe(500); // 499.5 rounds up
    expect(salePrice(1_001, 90)).toBe(100); // 100.1
  });
});

describe('saleWindowProblem', () => {
  const now = at('2026-11-20T00:00:00Z');
  it('accepts a window that ends in the future', () => {
    expect(saleWindowProblem(sale, now)).toBeNull();
  });
  it('refuses an end at or before the start, or in the past', () => {
    expect(saleWindowProblem({ startsAt: sale.endsAt, endsAt: sale.endsAt }, now)).toMatch(/after it starts/);
    expect(saleWindowProblem({ startsAt: '2026-11-01T00:00:00Z', endsAt: '2026-11-10T00:00:00Z' }, now)).toMatch(/future/);
  });
  it(`refuses a sale longer than ${SALE_MAX_DAYS} days`, () => {
    const startsAt = '2026-11-20T00:00:00.000Z';
    const ok = new Date(Date.parse(startsAt) + SALE_MAX_DAYS * 86_400_000).toISOString();
    const tooLong = new Date(Date.parse(ok) + 1).toISOString();
    expect(saleWindowProblem({ startsAt, endsAt: ok }, now)).toBeNull();
    expect(saleWindowProblem({ startsAt, endsAt: tooLong }, now)).toMatch(/at most/);
  });
  it('refuses an unreadable date', () => {
    expect(saleWindowProblem({ startsAt: 'soon', endsAt: sale.endsAt }, now)).toMatch(/valid/);
  });
});

describe('windowsOverlap', () => {
  it('treats touching windows as not overlapping', () => {
    const next = { startsAt: sale.endsAt, endsAt: '2026-12-05T00:00:00Z' };
    expect(windowsOverlap(sale, next)).toBe(false);
    expect(windowsOverlap(sale, { ...next, startsAt: '2026-11-29T00:00:00Z' })).toBe(true);
    expect(windowsOverlap(sale, { startsAt: '2026-11-28T00:00:00Z', endsAt: '2026-11-29T00:00:00Z' })).toBe(true);
  });
});

describe('saleBadge', () => {
  it('names the sale and the percent', () => {
    expect(saleBadge({ name: 'Black Friday', percent: 20 })).toBe('Black Friday · 20% off');
  });
});

describe('sale schemas', () => {
  it('needs a name, a whole percent in range and an ISO end', () => {
    const ok = createSaleSchema.parse({ name: '  Black Friday ', percent: 20, endsAt: sale.endsAt });
    expect(ok).toMatchObject({ name: 'Black Friday', bundleIds: [] });
    expect(createSaleSchema.safeParse({ name: 'B', percent: 20, endsAt: sale.endsAt }).success).toBe(false);
    expect(createSaleSchema.safeParse({ name: 'Sale', percent: 0, endsAt: sale.endsAt }).success).toBe(false);
    expect(createSaleSchema.safeParse({ name: 'Sale', percent: 91, endsAt: sale.endsAt }).success).toBe(false);
    expect(createSaleSchema.safeParse({ name: 'Sale', percent: 12.5, endsAt: sale.endsAt }).success).toBe(false);
    expect(createSaleSchema.safeParse({ name: 'Sale', percent: 20, endsAt: '29 Nov' }).success).toBe(false);
  });
  it('refuses a bundle listed twice', () => {
    expect(setSaleBundlesSchema.safeParse({ bundleIds: ['b1', 'b1'] }).success).toBe(false);
    expect(setSaleBundlesSchema.safeParse({ bundleIds: [] }).success).toBe(true);
  });
  it('needs something to change on update', () => {
    expect(updateSaleSchema.safeParse({}).success).toBe(false);
    expect(updateSaleSchema.safeParse({ name: 'Cyber Monday' }).success).toBe(true);
  });
});
