import { z } from 'zod';
import {
  PARTNER_ACTIVATION_REASON_MIN,
  PARTNER_DECISION_NOTE_MAX,
  PARTNER_REQUEST_KINDS,
  PARTNER_REQUEST_REASON_MAX,
  PARTNER_REQUEST_REASON_MIN,
  PARTNER_REQUEST_STATUSES,
} from '../rules/partner-requests';
import { phoneSchema } from './order.schemas';
import { NIGERIAN_STATES } from '../constants';
import { totpCodeSchema } from './partner-payout.schemas';
import { paginationSchema } from './common.schemas';

const reason = z
  .string()
  .trim()
  .min(PARTNER_REQUEST_REASON_MIN, `Say why in at least ${PARTNER_REQUEST_REASON_MIN} characters`)
  .max(PARTNER_REQUEST_REASON_MAX);

/** What the Head of Partner Network asks head office to decide (POST /ops/partners/:id/requests). */
export const createPartnerRequestSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('APPROVE_APPLICATION'), reason }),
  z.object({ kind: z.literal('REJECT_APPLICATION'), reason }),
  z.object({
    kind: z.literal('CONTACT_CHANGE'),
    reason,
    contactName: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email('Invalid email address').toLowerCase().optional(),
    phone: phoneSchema.optional(),
  }),
  z.object({
    kind: z.literal('COVERAGE_CHANGE'),
    reason,
    // Only real states (the application form's free text is not repeated here), each once.
    states: z
      .array(z.enum(NIGERIAN_STATES))
      .min(1, 'Choose at least one state')
      .max(NIGERIAN_STATES.length)
      .refine((v) => new Set(v).size === v.length, 'Each state once'),
  }),
]).superRefine((v, ctx) => {
  if (v.kind === 'CONTACT_CHANGE' && !v.contactName && !v.email && !v.phone) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Give the new contact name, email or phone', path: ['email'] });
  }
});
export type CreatePartnerRequestInput = z.infer<typeof createPartnerRequestSchema>;

/**
 * Head office's answer. Approving a contact change needs a fresh 2FA code,
 * exactly as editing the contacts directly does.
 */
export const decidePartnerRequestSchema = z.object({
  decision: z.enum(['APPROVE', 'DECLINE']),
  note: z.string().trim().max(PARTNER_DECISION_NOTE_MAX).optional(),
  totpCode: totpCodeSchema.optional(),
});
export type DecidePartnerRequestInput = z.infer<typeof decidePartnerRequestSchema>;

export const partnerRequestListSchema = paginationSchema.extend({
  status: z.enum(PARTNER_REQUEST_STATUSES).optional(),
  kind: z.enum(PARTNER_REQUEST_KINDS).optional(),
  vendorId: z.string().cuid('Invalid ID format').optional(),
});
export type PartnerRequestListQuery = z.infer<typeof partnerRequestListSchema>;

/** PATCH /ops/partners/:id/active: done by staff directly, with a reason head office is emailed. */
export const opsPartnerActiveSchema = z.object({
  isActive: z.boolean(),
  reason: z
    .string()
    .trim()
    .min(PARTNER_ACTIVATION_REASON_MIN, `Say why in at least ${PARTNER_ACTIVATION_REASON_MIN} characters`)
    .max(500),
});
export type OpsPartnerActiveInput = z.infer<typeof opsPartnerActiveSchema>;
