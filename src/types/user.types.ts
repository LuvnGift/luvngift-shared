import { Currency, StaffPermission, UserRole } from './common.types';

export interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: Date;
  role: UserRole;
  /** Empty unless `role` is STAFF. */
  staffPermissions?: StaffPermission[];
  /** Job title shown on the ops dashboard, e.g. "Head of Partner Network". */
  staffTitle?: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  profilePicture?: string;
  phone?: string;
  preferredCurrency: Currency;
  /** ISO 3166-1 alpha-2 code of the buyer's billing country; any country */
  buyerCountry?: string;
  /** State / province / region of the billing address: required for Canada, optional elsewhere */
  buyerProvince?: string;
  /** Buyer's billing street address */
  billingStreet?: string;
  /** Second line of the billing street address: apartment, suite, unit */
  billingStreet2?: string;
  /** Buyer's billing city */
  billingCity?: string;
  /** Buyer's billing postal / ZIP code */
  billingPostalCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * GET {web}/api/geo: the ISO country code the caller's IP address points to,
 * or null. A guess for display and form pre-fill only, never stored.
 */
export interface GeoCountryResponse {
  country: string | null;
  /**
   * Whether analytics wait for a yes in this visitor's region
   * (`analyticsConsentRequired`). Optional: older web builds do not send it,
   * and a client reading none must treat it as true.
   */
  consentRequired?: boolean;
}

export interface Address {
  id: string;
  userId: string;
  recipientName: string;
  recipientPhone: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  isDefault: boolean;
  createdAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
