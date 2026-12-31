import { describe, expect, it } from 'vitest';
import { formatDeliveryWindow, promisedDelivery } from '../src/rules/delivery';

describe('formatDeliveryWindow', () => {
  it('shortens the start within one month', () => {
    expect(formatDeliveryWindow('2026-08-12T10:00:00Z', '2026-08-17T10:00:00Z')).toBe('12–17 August');
  });

  it('names both months across a month end', () => {
    expect(formatDeliveryWindow('2026-08-29T10:00:00Z', '2026-09-03T10:00:00Z')).toBe('29 August–3 September');
  });

  it('reads the days in UTC, so a late-evening time does not shift a day', () => {
    expect(formatDeliveryWindow('2026-08-12T23:30:00Z', '2026-08-17T23:30:00Z')).toBe('12–17 August');
  });

  it('is one day when the window has no width, and blank for a bad date', () => {
    expect(formatDeliveryWindow('2026-08-12T10:00:00Z', '2026-08-12T10:00:00Z')).toBe('12 August');
    expect(formatDeliveryWindow('nope', '2026-08-12T10:00:00Z')).toBe('');
  });
});

describe('promisedDelivery', () => {
  const window = { deliveryWindowFrom: '2026-08-12T10:00:00Z', deliveryWindowTo: '2026-08-17T10:00:00Z' };

  it('is the buyer’s own date when they chose one', () => {
    expect(promisedDelivery({ ...window, preferredDeliveryDate: '2026-08-20T12:00:00.000Z' })).toEqual({
      kind: 'CHOSEN',
      label: '20 August 2026',
    });
  });

  it('is the recorded window otherwise', () => {
    expect(promisedDelivery({ ...window, preferredDeliveryDate: null })).toEqual({ kind: 'WINDOW', label: '12–17 August' });
  });

  it('is nothing when the order has neither', () => {
    expect(promisedDelivery({})).toBeNull();
    expect(promisedDelivery({ deliveryWindowFrom: '2026-08-12T10:00:00Z' })).toBeNull();
  });
});
