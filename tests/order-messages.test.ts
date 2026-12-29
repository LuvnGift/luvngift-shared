import { describe, expect, it } from 'vitest';
import { orderKindOf, orderMessagingBlock } from '../src';

// Who may post on an order's message thread: the API enforces it on both
// sides, and web, mobile and admin show its reason.
describe('orderMessagingBlock', () => {
  const paidBundle = { status: 'PROCESSING', subscriptionId: null, quoteStatus: null, paymentStatus: 'SUCCEEDED' };
  const cycle = { status: 'PENDING', subscriptionId: 'sub_1', quoteStatus: null, paymentStatus: null };
  const custom = { status: 'PENDING', subscriptionId: null, quoteStatus: 'AWAITING_QUOTE', paymentStatus: null };

  it.each(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED'])('opens a paid bundle order that is %s', (status) => {
    expect(orderMessagingBlock({ ...paidBundle, status })).toBeNull();
  });

  it('opens a subscription cycle, which has no payment row', () => {
    expect(orderMessagingBlock(cycle)).toBeNull();
    expect(orderMessagingBlock({ ...cycle, status: 'DELIVERED' })).toBeNull();
  });

  it('opens a custom request before it is paid, as before', () => {
    expect(orderMessagingBlock(custom)).toBeNull();
    expect(orderMessagingBlock({ ...custom, quoteStatus: 'DECLINED' })).toBeNull();
  });

  it.each(['PENDING', 'FAILED', null, undefined])('refuses an unpaid bundle order (payment %s)', (paymentStatus) => {
    expect(orderMessagingBlock({ ...paidBundle, status: 'PENDING', paymentStatus })).toMatch(/paid/i);
  });

  it.each(['CANCELLED', 'REFUNDED'])('closes every kind of order once %s', (status) => {
    for (const order of [paidBundle, cycle, custom]) {
      expect(orderMessagingBlock({ ...order, status })).toMatch(/closed/i);
    }
  });
});

describe('orderKindOf', () => {
  it('tells the three kinds apart, subscription first', () => {
    expect(orderKindOf({ subscriptionId: null, quoteStatus: null })).toBe('BUNDLE');
    expect(orderKindOf({ subscriptionId: null, quoteStatus: 'QUOTED' })).toBe('CUSTOM');
    expect(orderKindOf({ subscriptionId: 'sub_1', quoteStatus: null })).toBe('SUBSCRIPTION');
  });
});
