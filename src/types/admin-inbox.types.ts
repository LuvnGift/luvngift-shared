import type { AdminInboxSection } from '../rules/admin-inbox';

/** One inbox entry, as the admin who reads it sees it. */
export interface AdminNotificationView {
  id: string;
  section: AdminInboxSection;
  /** The alert's subject line. */
  title: string;
  /** Where it leads in the dashboard; null when it has no page. */
  link: string | null;
  createdAt: string;
  /** For THIS admin: read state is per person. */
  isRead: boolean;
}

/** Unread counts for the bell and the sidebar. */
export interface AdminInboxSummary {
  unread: number;
  bySection: Partial<Record<AdminInboxSection, number>>;
}
