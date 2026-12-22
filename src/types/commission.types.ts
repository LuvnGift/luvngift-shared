import type { CommissionStatementMaths } from '../rules/commission';

export interface CommissionPaymentView {
  amountNgn: number;
  reference: string;
  paidAt: string;
  recordedByEmail: string;
}

/** One staff member's month. Lines carry an order reference and the commission only: never order money. */
export interface StaffCommissionStatement extends CommissionStatementMaths {
  monthEnded: boolean;
  payment: CommissionPaymentView | null;
  /** Why a payment cannot be recorded now, or null. */
  paymentProblem: string | null;
}

/** Admin's view of a month: every staff member with a rate or anything in the month. */
export interface AdminCommissionMonth {
  month: string;
  statements: (StaffCommissionStatement & {
    staff: { id: string; name: string; email: string; title: string | null };
    rateNgn: number;
  })[];
}

/** What the Head sees on /ops/commission. */
export interface OpsCommission {
  rateNgn: number;
  statement: StaffCommissionStatement;
  /** The last 12 months, newest first. */
  months: { month: string; monthTotalNgn: number; deliveries: number; paid: boolean }[];
}
