import { describe, expect, it } from 'vitest';
import {
  createPartnerRequestSchema,
  describePartnerRequestChanges,
  decidePartnerRequestSchema,
  opsPartnerActiveSchema,
  partnerActivationProblem,
  partnerRequestProblem,
} from '../src';

const reason = 'Visited their shop and tasted the sample.';

describe('partnerRequestProblem', () => {
  it('lets an applicant decision through only while the application is pending', () => {
    expect(partnerRequestProblem('APPROVE_APPLICATION', { status: 'PENDING' })).toBeNull();
    expect(partnerRequestProblem('REJECT_APPLICATION', { status: 'PENDING' })).toBeNull();
    expect(partnerRequestProblem('APPROVE_APPLICATION', { status: 'APPROVED' })).toMatch(/already been decided/);
    expect(partnerRequestProblem('REJECT_APPLICATION', { status: 'REJECTED' })).toMatch(/already been decided/);
  });

  it('allows contact and coverage changes for applicants and partners, never a rejected business', () => {
    for (const kind of ['CONTACT_CHANGE', 'COVERAGE_CHANGE'] as const) {
      expect(partnerRequestProblem(kind, { status: 'PENDING' })).toBeNull();
      expect(partnerRequestProblem(kind, { status: 'APPROVED' })).toBeNull();
      expect(partnerRequestProblem(kind, { status: 'REJECTED' })).not.toBeNull();
    }
  });
});

describe('partnerActivationProblem', () => {
  it('only switches approved partners, and only to the other state', () => {
    expect(partnerActivationProblem({ status: 'APPROVED', isActive: true }, false)).toBeNull();
    expect(partnerActivationProblem({ status: 'APPROVED', isActive: false }, true)).toBeNull();
    expect(partnerActivationProblem({ status: 'APPROVED', isActive: true }, true)).toMatch(/already active/);
    expect(partnerActivationProblem({ status: 'PENDING', isActive: true }, false)).toMatch(/approved partner/);
  });
});

describe('createPartnerRequestSchema', () => {
  it('needs a real reason', () => {
    expect(createPartnerRequestSchema.safeParse({ kind: 'APPROVE_APPLICATION', reason: 'ok' }).success).toBe(false);
    expect(createPartnerRequestSchema.safeParse({ kind: 'APPROVE_APPLICATION', reason }).success).toBe(true);
  });

  it('needs at least one contact field, and lower-cases the email', () => {
    expect(createPartnerRequestSchema.safeParse({ kind: 'CONTACT_CHANGE', reason }).success).toBe(false);
    const ok = createPartnerRequestSchema.parse({ kind: 'CONTACT_CHANGE', reason, email: 'New@Shop.NG' });
    expect(ok).toMatchObject({ email: 'new@shop.ng' });
  });

  it('takes only Nigerian states, each once, at least one', () => {
    expect(createPartnerRequestSchema.safeParse({ kind: 'COVERAGE_CHANGE', reason, states: [] }).success).toBe(false);
    expect(createPartnerRequestSchema.safeParse({ kind: 'COVERAGE_CHANGE', reason, states: ['Lagos', 'Lagos'] }).success).toBe(false);
    expect(createPartnerRequestSchema.safeParse({ kind: 'COVERAGE_CHANGE', reason, states: ['Ontario'] }).success).toBe(false);
    expect(createPartnerRequestSchema.safeParse({ kind: 'COVERAGE_CHANGE', reason, states: ['Lagos', 'Ogun'] }).success).toBe(true);
  });
});

describe('decision and activation schemas', () => {
  it('accepts an optional 6-digit code', () => {
    expect(decidePartnerRequestSchema.safeParse({ decision: 'APPROVE', totpCode: '123456' }).success).toBe(true);
    expect(decidePartnerRequestSchema.safeParse({ decision: 'APPROVE', totpCode: '12' }).success).toBe(false);
  });

  it('needs a reason to deactivate or reinstate', () => {
    expect(opsPartnerActiveSchema.safeParse({ isActive: false, reason: 'late' }).success).toBe(false);
    expect(opsPartnerActiveSchema.safeParse({ isActive: false, reason: 'Missed three deliveries in a row.' }).success).toBe(true);
  });
});

describe('describePartnerRequestChanges', () => {
  const partner = { contactName: 'Ama', email: 'ama@shop.ng', phone: '0801', states: ['Lagos'] } as any;
  it('lists each contact field that would change', () => {
    expect(
      describePartnerRequestChanges({ payload: { kind: 'CONTACT_CHANGE', email: 'new@shop.ng', phone: '0802' }, partner }),
    ).toEqual(['Email: ama@shop.ng → new@shop.ng', 'Phone: 0801 → 0802']);
  });
  it('shows coverage before and after, and nothing for applicant decisions', () => {
    expect(describePartnerRequestChanges({ payload: { kind: 'COVERAGE_CHANGE', states: ['Lagos', 'Ogun'] }, partner })).toEqual([
      'States: Lagos → Lagos, Ogun',
    ]);
    expect(describePartnerRequestChanges({ payload: { kind: 'APPROVE_APPLICATION' }, partner })).toEqual([]);
  });
});
