import { lagosMonthBounds, lagosMonthOf } from './payouts';
import { shortId } from './order-ref';

/**
 * The Head of Partner Network's pay: a fixed naira amount per delivered order,
 * set by admin per staff member (user decision 2026-12-21). Pure maths only.
 *
 * A commission row is written once per delivered order per staff member, with
 * the amount at that moment. A refund or cancellation voids it. Statements are
 * by Lagos month and never change after the fact: an order delivered in one
 * month and refunded in a later one shows +amount in the first and -amount in
 * the second. A payment settles everything owed up to the end of its month.
 */

/** ₦1m per delivery: a typo guard, not a business limit. Kobo. */
export const STAFF_COMMISSION_MAX_NGN = 1_000_000_00;

export interface CommissionRow {
  id: string;
  orderId: string;
  amountNgn: number;
  accruedAt: Date | string;
  voidedAt: Date | string | null;
}

export interface CommissionPaymentRow {
  month: string;
  amountNgn: number;
}

export type CommissionLineKind = 'EARNED' | 'VOIDED';

export interface CommissionLine {
  commissionId: string;
  orderId: string;
  reference: string;
  kind: CommissionLineKind;
  /** Signed: negative for a void. Kobo. */
  amountNgn: number;
  at: string;
}

const time = (d: Date | string) => new Date(d).getTime();

/**
 * One month's lines. An order delivered and voided in the same month nets to
 * nothing and is left out; a void of an earlier month's delivery is a
 * negative line here.
 */
export function commissionLinesFor(rows: CommissionRow[], month: string): CommissionLine[] {
  const { start, end } = lagosMonthBounds(month);
  const inMonth = (d: Date | string) => time(d) >= start.getTime() && time(d) < end.getTime();
  const lines: CommissionLine[] = [];
  for (const r of rows) {
    const earned = inMonth(r.accruedAt);
    const voided = r.voidedAt !== null && inMonth(r.voidedAt);
    if (earned && !voided) lines.push(line(r, 'EARNED', r.amountNgn, r.accruedAt));
    if (voided && !earned) lines.push(line(r, 'VOIDED', -r.amountNgn, r.voidedAt!));
  }
  return lines.sort((a, b) => time(a.at) - time(b.at));
}

function line(r: CommissionRow, kind: CommissionLineKind, amountNgn: number, at: Date | string): CommissionLine {
  return { commissionId: r.id, orderId: r.orderId, reference: shortId(r.orderId), kind, amountNgn, at: new Date(at).toISOString() };
}

/** What was earned (net of voids) before an instant. */
export function commissionEarnedBefore(rows: CommissionRow[], before: Date): number {
  const t = before.getTime();
  return rows.reduce((sum, r) => {
    let n = sum;
    if (time(r.accruedAt) < t) n += r.amountNgn;
    if (r.voidedAt !== null && time(r.voidedAt) < t) n -= r.amountNgn;
    return n;
  }, 0);
}

export interface CommissionStatementMaths {
  month: string;
  /** Owed from earlier months and not yet paid (may be negative after a late void). */
  broughtForwardNgn: number;
  lines: CommissionLine[];
  monthTotalNgn: number;
  /** Brought forward + this month. What a payment for this month settles. */
  payableNgn: number;
  deliveries: number;
}

export function commissionStatement(
  rows: CommissionRow[],
  payments: CommissionPaymentRow[],
  month: string,
): CommissionStatementMaths {
  const { start } = lagosMonthBounds(month);
  const paidBefore = payments.filter((p) => p.month < month).reduce((s, p) => s + p.amountNgn, 0);
  const broughtForwardNgn = commissionEarnedBefore(rows, start) - paidBefore;
  const lines = commissionLinesFor(rows, month);
  const monthTotalNgn = lines.reduce((s, l) => s + l.amountNgn, 0);
  return {
    month,
    broughtForwardNgn,
    lines,
    monthTotalNgn,
    payableNgn: broughtForwardNgn + monthTotalNgn,
    deliveries: lines.filter((l) => l.kind === 'EARNED').length,
  };
}

/**
 * Why a payment for `month` cannot be recorded, or null. Months are paid in
 * order: a payment settles everything up to its month's end, so recording an
 * earlier month after a later one would pay the same money twice.
 */
export function commissionPaymentProblem(
  month: string,
  payableNgn: number,
  payments: CommissionPaymentRow[],
  now = new Date(),
): string | null {
  if (lagosMonthBounds(month).end.getTime() > now.getTime()) return 'This month has not ended yet in Lagos.';
  if (payments.some((p) => p.month >= month)) return 'This month, or a later one, is already paid.';
  if (payableNgn <= 0) return 'Nothing is owed for this month.';
  return null;
}

/** The `YYYY-MM` month before (or `n` months before) one. */
export function previousMonth(month: string, n = 1): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** This Lagos month. */
export const currentLagosMonth = (now = new Date()) => lagosMonthOf(now);
