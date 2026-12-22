import { describe, expect, it } from 'vitest';
import {
  commissionLinesFor,
  commissionPaymentProblem,
  commissionStatement,
  previousMonth,
  setStaffCommissionSchema,
  type CommissionRow,
} from '../src';

// Lagos is UTC+1: 2026-11-30T23:30Z is already 1 December in Lagos.
const row = (id: string, accruedAt: string, voidedAt: string | null = null, amountNgn = 5_000_00): CommissionRow => ({
  id,
  orderId: `order_${id}_00000000`,
  amountNgn,
  accruedAt,
  voidedAt,
});

describe('commissionLinesFor', () => {
  it('places a delivery in its Lagos month', () => {
    const rows = [row('a', '2026-11-30T23:30:00Z')];
    expect(commissionLinesFor(rows, '2026-11')).toEqual([]);
    expect(commissionLinesFor(rows, '2026-12')).toHaveLength(1);
  });

  it('leaves out a delivery voided in the same month', () => {
    expect(commissionLinesFor([row('a', '2026-12-02T10:00:00Z', '2026-12-20T10:00:00Z')], '2026-12')).toEqual([]);
  });

  it('shows a later void as a negative line in the void month, leaving the earlier month alone', () => {
    const rows = [row('a', '2026-11-10T10:00:00Z', '2026-12-05T10:00:00Z')];
    expect(commissionLinesFor(rows, '2026-11').map((l) => l.amountNgn)).toEqual([5_000_00]);
    const dec = commissionLinesFor(rows, '2026-12');
    expect(dec.map((l) => [l.kind, l.amountNgn])).toEqual([['VOIDED', -5_000_00]]);
    expect(dec[0].reference).toMatch(/^#/);
  });
});

describe('commissionStatement', () => {
  const rows = [
    row('a', '2026-11-10T10:00:00Z'),
    row('b', '2026-11-12T10:00:00Z', '2026-12-05T10:00:00Z'),
    row('c', '2026-12-08T10:00:00Z', null, 6_000_00),
  ];

  it('carries an unpaid month forward', () => {
    const s = commissionStatement(rows, [], '2026-12');
    expect(s.broughtForwardNgn).toBe(10_000_00);
    expect(s.monthTotalNgn).toBe(1_000_00);
    expect(s.payableNgn).toBe(11_000_00);
    expect(s.deliveries).toBe(1);
  });

  it('a paid month brings nothing forward but the later void still nets off', () => {
    const s = commissionStatement(rows, [{ month: '2026-11', amountNgn: 10_000_00 }], '2026-12');
    expect(s.broughtForwardNgn).toBe(0);
    expect(s.payableNgn).toBe(1_000_00);
  });
});

describe('commissionPaymentProblem', () => {
  const now = new Date('2026-12-21T10:00:00Z');
  it('refuses a month that has not ended, nothing owed, or a month already covered', () => {
    expect(commissionPaymentProblem('2026-12', 1, [], now)).toMatch(/not ended/);
    expect(commissionPaymentProblem('2026-11', 0, [], now)).toMatch(/Nothing/);
    expect(commissionPaymentProblem('2026-10', 1, [{ month: '2026-11', amountNgn: 1 }], now)).toMatch(/already paid/);
    expect(commissionPaymentProblem('2026-11', 1, [{ month: '2026-10', amountNgn: 1 }], now)).toBeNull();
  });
});

it('previousMonth crosses a year', () => {
  expect(previousMonth('2026-01')).toBe('2025-12');
  expect(previousMonth('2026-12', 11)).toBe('2026-01');
});

it('the rate has a typo guard', () => {
  expect(setStaffCommissionSchema.safeParse({ amountNgn: 5_000_00 }).success).toBe(true);
  expect(setStaffCommissionSchema.safeParse({ amountNgn: 2_000_000_00 }).success).toBe(false);
  expect(setStaffCommissionSchema.safeParse({ amountNgn: -1 }).success).toBe(false);
});
