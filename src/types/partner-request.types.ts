import type { PartnerRequestKind, PartnerRequestStatus } from '../rules/partner-requests';

/** The change asked for, by kind. Applicant decisions carry nothing beyond the reason. */
export type PartnerRequestPayload =
  | { kind: 'APPROVE_APPLICATION' }
  | { kind: 'REJECT_APPLICATION' }
  | { kind: 'CONTACT_CHANGE'; contactName?: string; email?: string; phone?: string }
  | { kind: 'COVERAGE_CHANGE'; states: string[] };

/** A partner request as both dashboards show it. Never money, never bank or ID data. */
export interface PartnerRequestView {
  id: string;
  kind: PartnerRequestKind;
  status: PartnerRequestStatus;
  payload: PartnerRequestPayload;
  reason: string;
  partner: {
    id: string;
    name: string;
    state: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    isActive: boolean;
    /** What a change would replace, so the decision is made against what is on file now. */
    contactName: string | null;
    email: string;
    phone: string;
    states: string[];
  };
  requestedByName: string;
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  /** Why approving would be refused now (e.g. decided elsewhere meanwhile), or null. */
  problem: string | null;
}
