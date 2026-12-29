/**
 * The admin inbox (2026-12-28). Every alert emailed to ops is also kept here,
 * filed under the dashboard section it belongs to, so an admin who logs in
 * sees what happened while they were away, and the sidebar counts it per
 * section (the way Partner Requests already counted pending requests).
 *
 * A section key is the admin path segment it opens: `orders` is /admin/orders.
 * `other` has no section of its own and is only in the inbox.
 */
export const ADMIN_INBOX_SECTIONS = [
  'orders',
  'subscriptions',
  'subscription-plans',
  'bundles',
  'vendors',
  'partner-requests',
  'chat',
  'reviews',
  'users',
  'careers',
  'maintenance',
  'other',
] as const;
export type AdminInboxSection = (typeof ADMIN_INBOX_SECTIONS)[number];

/** Where a section's page is, or null for `other`. */
export const adminSectionPath = (section: AdminInboxSection): string | null =>
  section === 'other' ? null : `/admin/${section}`;

/**
 * The section an admin page belongs to, for clearing its count on a visit.
 * Segment-aware: /admin/orders/123 is `orders`, /admin/ordersx is nothing.
 */
export function adminSectionOf(pathname: string): AdminInboxSection | null {
  const segment = /^\/admin\/([^/?#]+)/.exec(pathname)?.[1];
  if (!segment || segment === 'other') return null;
  return (ADMIN_INBOX_SECTIONS as readonly string[]).includes(segment) ? (segment as AdminInboxSection) : null;
}

/** Retries of one alert within this window are one inbox entry. */
export const ADMIN_INBOX_DEDUPE_MINUTES = 30;
/** Entries older than this are removed by the retention sweep. */
export const ADMIN_INBOX_RETENTION_DAYS = 180;
