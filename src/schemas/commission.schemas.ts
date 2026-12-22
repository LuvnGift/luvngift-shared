import { z } from 'zod';
import { STAFF_COMMISSION_MAX_NGN } from '../rules/commission';
import { payoutMonthSchema, totpCodeSchema } from './partner-payout.schemas';

/** Admin sets a staff member's commission per delivered order (kobo; 0 = none). Needs 2FA. */
export const setStaffCommissionSchema = z.object({
  amountNgn: z.number().int().min(0).max(STAFF_COMMISSION_MAX_NGN, 'That is more than ₦1,000,000 per delivery'),
  totpCode: totpCodeSchema.optional(),
});
export type SetStaffCommissionInput = z.infer<typeof setStaffCommissionSchema>;

/** A Lagos month to show; defaults to the current one. */
export const commissionMonthQuerySchema = z.object({ month: payoutMonthSchema.optional() });
export type CommissionMonthQuery = z.infer<typeof commissionMonthQuerySchema>;

export const COMMISSION_REFERENCE_MAX = 100;

/** Admin records that a month's commission was paid (money moved offline). Needs 2FA. */
export const recordCommissionPaymentSchema = z.object({
  staffUserId: z.string().cuid('Invalid ID format'),
  month: payoutMonthSchema,
  reference: z.string().trim().min(3, 'Enter the transfer reference').max(COMMISSION_REFERENCE_MAX),
  totpCode: totpCodeSchema.optional(),
});
export type RecordCommissionPaymentInput = z.infer<typeof recordCommissionPaymentSchema>;
