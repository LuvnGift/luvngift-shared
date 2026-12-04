import { Currency, UserRole } from './common.types';
import type { BuyerCountry } from '../rules/billing';

export interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: Date;
  role: UserRole;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  profilePicture?: string;
  phone?: string;
  preferredCurrency: Currency;
  /** ISO 3166-1 alpha-2 country code of the buyer (e.g. 'CA', 'US', 'GB') */
  buyerCountry?: string;
  /** Province/state code — required for Canada (drives tax), optional for US/GB */
  buyerProvince?: string;
  /** Buyer's billing street address */
  billingStreet?: string;
  /** Buyer's billing city */
  billingCity?: string;
  /** Buyer's billing postal / ZIP code */
  billingPostalCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * GET {web}/api/geo: the country the caller's IP address points to, when it
 * is one we take payment from. A guess for display and form pre-fill only.
 */
export interface GeoCountryResponse {
  country: BuyerCountry | null;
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
