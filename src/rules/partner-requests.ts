import type { PartnerRequestView } from '../types/partner-request.types';

/**
 * Partner requests: what the Head of Partner Network asks head office to
 * decide. Staff run vetting and follow-ups themselves; these four changes need
 * the founder's approval, because each one either lets a business start
 * receiving orders or changes where bank-details links and orders go.
 *
 * Pure: the API refuses a request (or its approval) with the same function
 * the dashboards use to grey the button.
 */

export const PARTNER_REQUEST_KINDS = [
  'APPROVE_APPLICATION',
  'REJECT_APPLICATION',
  'CONTACT_CHANGE',
  'COVERAGE_CHANGE',
] as const;
export type PartnerRequestKind = (typeof PARTNER_REQUEST_KINDS)[number];

export const PARTNER_REQUEST_STATUSES = ['PENDING', 'APPROVED', 'DECLINED', 'WITHDRAWN'] as const;
export type PartnerRequestStatus = (typeof PARTNER_REQUEST_STATUSES)[number];

export const PARTNER_REQUEST_LABELS: Record<PartnerRequestKind, string> = {
  APPROVE_APPLICATION: 'Approve applicant',
  REJECT_APPLICATION: 'Reject applicant',
  CONTACT_CHANGE: 'Change contact details',
  COVERAGE_CHANGE: 'Change states covered',
};

export const PARTNER_REQUEST_REASON_MIN = 10;
export const PARTNER_REQUEST_REASON_MAX = 1000;
export const PARTNER_DECISION_NOTE_MAX = 1000;
/** Deactivating or reinstating a partner needs a reason too (it is emailed to head office). */
export const PARTNER_ACTIVATION_REASON_MIN = 10;

export interface PartnerRequestSubject {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
}

/**
 * Why this kind of request cannot be made (or approved) for this partner now,
 * or null. An applicant decision needs an applicant still PENDING; a change to
 * a rejected business has nothing to change.
 */
export function partnerRequestProblem(kind: PartnerRequestKind, partner: PartnerRequestSubject): string | null {
  if (kind === 'APPROVE_APPLICATION' || kind === 'REJECT_APPLICATION') {
    return partner.status === 'PENDING' ? null : 'This application has already been decided.';
  }
  return partner.status === 'REJECTED' ? 'This business was rejected; there is nothing to change.' : null;
}

/** Who may deactivate or reinstate: approved partners only (an applicant is decided, not switched off). */
export function partnerActivationProblem(partner: PartnerRequestSubject & { isActive: boolean }, isActive: boolean): string | null {
  if (partner.status !== 'APPROVED') return 'Only an approved partner can be deactivated or reinstated.';
  if (partner.isActive === isActive) return isActive ? 'This partner is already active.' : 'This partner is already deactivated.';
  return null;
}

/** What approving would change, one line per field, against what is on file now. */
export function describePartnerRequestChanges(view: Pick<PartnerRequestView, 'payload' | 'partner'>): string[] {
  const p = view.payload;
  const was = view.partner;
  if (p.kind === 'CONTACT_CHANGE') {
    return [
      p.contactName ? `Contact name: ${was.contactName ?? '-'} → ${p.contactName}` : null,
      p.email ? `Email: ${was.email} → ${p.email}` : null,
      p.phone ? `Phone: ${was.phone} → ${p.phone}` : null,
    ].filter((l): l is string => l !== null);
  }
  if (p.kind === 'COVERAGE_CHANGE') {
    return [`States: ${was.states.join(', ') || 'none'} → ${p.states.join(', ')}`];
  }
  return [];
}
