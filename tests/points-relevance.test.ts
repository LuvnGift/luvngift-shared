import { describe, it, expect } from 'vitest';
import { planKindEarnsPoints, pointsAreRelevant } from '../src';

const none = { balance: 0, historyCount: 0 };
const sub = (kind: string | undefined, status = 'ACTIVE') => ({ status, plan: { kind } });

describe('planKindEarnsPoints', () => {
  it('earns only on an allowance box, and treats a missing kind as one', () => {
    expect(planKindEarnsPoints('ALLOWANCE')).toBe(true);
    expect(planKindEarnsPoints(undefined)).toBe(true);
    expect(planKindEarnsPoints('CURATED')).toBe(false);
    expect(planKindEarnsPoints('BASKET')).toBe(false);
  });
});

describe('pointsAreRelevant', () => {
  it('hides points from curated and basket subscribers who never had any', () => {
    expect(pointsAreRelevant(none, [sub('CURATED'), sub('BASKET')])).toBe(false);
    expect(pointsAreRelevant(none, [])).toBe(false);
  });

  it('shows them on a live allowance plan, but not a cancelled one', () => {
    expect(pointsAreRelevant(none, [sub('ALLOWANCE')])).toBe(true);
    expect(pointsAreRelevant(none, [sub('ALLOWANCE', 'CANCELLED')])).toBe(false);
  });

  it('always shows a balance or past points, whatever the plans', () => {
    expect(pointsAreRelevant({ balance: 600, historyCount: 2 }, [sub('CURATED')])).toBe(true);
    expect(pointsAreRelevant({ balance: 0, historyCount: 1 }, [])).toBe(true);
  });
});
