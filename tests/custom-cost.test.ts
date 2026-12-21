import { describe, expect, it } from 'vitest';
import { customCostProposalBlock, proposeCustomCostSchema, withoutBudgetLine } from '../src';

describe('withoutBudgetLine', () => {
  it('drops the customer budget and keeps the rest', () => {
    const text = '[CUSTOM REQUEST]\nOccasion: Birthday\nBudget: 150 CAD\nNotes: no nuts';
    expect(withoutBudgetLine(text)).toBe('[CUSTOM REQUEST]\nOccasion: Birthday\nNotes: no nuts');
    expect(withoutBudgetLine(null)).toBeNull();
  });
});

describe('customCostProposalBlock', () => {
  it('allows a cost before quoting, after changes are asked for, or after a no', () => {
    for (const quoteStatus of ['AWAITING_QUOTE', 'CHANGES_REQUESTED', 'DECLINED'] as const) {
      expect(customCostProposalBlock({ status: 'PENDING', quoteStatus })).toBeNull();
    }
  });
  it('refuses once quoted or accepted, a closed request, or a non-custom order', () => {
    expect(customCostProposalBlock({ status: 'PENDING', quoteStatus: 'QUOTED' })).not.toBeNull();
    expect(customCostProposalBlock({ status: 'PENDING', quoteStatus: 'ACCEPTED' })).not.toBeNull();
    expect(customCostProposalBlock({ status: 'CANCELLED', quoteStatus: 'DECLINED' })).not.toBeNull();
    expect(customCostProposalBlock({ status: 'PENDING', quoteStatus: null })).toMatch(/not a custom request/);
  });
});

describe('proposeCustomCostSchema', () => {
  it('needs a positive naira cost that fits in one order', () => {
    expect(proposeCustomCostSchema.safeParse({ goodsNgn: 0 }).success).toBe(false);
    expect(proposeCustomCostSchema.safeParse({ goodsNgn: 45_000_00 }).success).toBe(true);
    expect(proposeCustomCostSchema.safeParse({ goodsNgn: 3_000_000_000 }).success).toBe(false);
  });
});
