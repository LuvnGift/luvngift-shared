import { describe, it, expect } from 'vitest';
import { adminSectionOf, adminSectionPath, adminInboxListSchema } from '../src';

describe('adminSectionOf', () => {
  it('finds the section of an admin page, segment-aware', () => {
    expect(adminSectionOf('/admin/orders')).toBe('orders');
    expect(adminSectionOf('/admin/orders/abc?x=1')).toBe('orders');
    expect(adminSectionOf('/admin/subscription-plans')).toBe('subscription-plans');
    expect(adminSectionOf('/admin/subscriptions/sub_1')).toBe('subscriptions');
  });

  it('is nothing for the dashboard, an unknown page or the inbox-only section', () => {
    expect(adminSectionOf('/admin')).toBeNull();
    expect(adminSectionOf('/admin/ordersx')).toBeNull();
    expect(adminSectionOf('/admin/other')).toBeNull();
    expect(adminSectionOf('/ops')).toBeNull();
  });
});

describe('adminSectionPath', () => {
  it('opens the section page, and nothing for other', () => {
    expect(adminSectionPath('vendors')).toBe('/admin/vendors');
    expect(adminSectionPath('other')).toBeNull();
  });
});

describe('adminInboxListSchema', () => {
  it('reads the unread filter from a query string', () => {
    expect(adminInboxListSchema.parse({ unread: 'true', section: 'orders' })).toMatchObject({
      unread: true,
      section: 'orders',
      page: 1,
    });
    expect(adminInboxListSchema.safeParse({ section: 'nope' }).success).toBe(false);
  });
});
