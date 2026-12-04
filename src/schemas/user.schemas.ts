import { z } from 'zod';
import { isCountryCode } from '../constants/countries';
import { needsPostalCode, needsRegion } from '../rules/billing';

// ── Reusable primitives ──────────────────────────────────────────────────────

/** Letters (incl. accented), spaces, hyphens, apostrophes only. Trims whitespace. */
const nameField = (label: string, min = 1, max = 50) =>
  z.string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`)
    .regex(
      /^[a-zA-ZÀ-ÖØ-öø-ÿ'\-\s]+$/,
      `${label} can only contain letters, hyphens, and apostrophes`,
    );

/** Letters, digits, spaces, hyphens, apostrophes, periods — for city/state/place names */
const placeField = (label: string, min = 2, max = 100) =>
  z.string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`)
    .regex(
      /^[a-zA-ZÀ-ÖØ-öø-ÿ0-9'\-\s.]+$/,
      `${label} contains invalid characters`,
    );

/** E.164-compatible phone: must start with + and country code, followed by digits only.
 *  Examples: +1 555 000 0000, +234 801 234 5678, +44 20 7946 0958
 *  This validates phone format before backend validation with libphonenumber-js
 */
const phoneField = z
  .string()
  .trim()
  .refine(
    (val) => {
      // Must start with +
      if (!val.startsWith('+')) return false;
      // Remove + and all non-digit characters
      const digitsOnly = val.slice(1).replace(/\D/g, '');
      // Must have between 10 and 15 digits (E.164 standard)
      if (digitsOnly.length < 10 || digitsOnly.length > 15) return false;
      // Cannot have invalid character combinations (e.g., "----" or "()" with no digits)
      const cleaned = val.replace(/[\s\-().]/g, '');
      const hasInvalidChars = cleaned.match(/[^+\d]/);
      return !hasInvalidChars;
    },
    'Enter a valid international phone number (e.g., +1 555 000 0000 or +234 801 234 5678)',
  );

/** YYYY-MM-DD string that is a valid past date */
const dobField = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use format YYYY-MM-DD')
  .refine((val) => {
    const d = new Date(val);
    return !isNaN(d.getTime()) && d < new Date();
  }, 'Date of birth must be a valid past date')
  .optional();

/** Street addresses can contain letters, digits, spaces, and common punctuation */
const streetField = (min = 5, max = 200) =>
  z.string()
    .trim()
    .min(min, 'Street address is required')
    .max(max)
    .regex(/^[a-zA-ZÀ-ÖØ-öø-ÿ0-9\s,.'#\-/]+$/, 'Street address contains invalid characters');

/**
 * A billing field left blank (or cleared) arrives as ''. The billing form
 * always sends every field, so blank means "none": null clears a saved value
 * instead of keeping one from a previous address.
 */
const blankToNull = (v: string): string | null => v || null;

/** Recipient postal code. Optional; a field left blank arrives as '' and is treated as not given. */
const postalField = z
  .string()
  .trim()
  .max(20)
  .regex(/^[a-zA-Z0-9\s\-]*$/, 'Enter a valid postal / ZIP code')
  .transform((v) => v || undefined)
  .optional();

/**
 * State, province, county or region of the billing address, in any country.
 * Same characters as a city (accents, apostrophes, dots: "Baden-Württemberg",
 * "Côte-d'Or", "St. Gallen"). Required unless the country has none: see
 * updateLocationSchema.
 */
const provinceField = () =>
  z.string()
    .trim()
    .max(50, 'State / province must be at most 50 characters')
    .regex(/^[a-zA-ZÀ-ÖØ-öø-ÿ0-9'\-\s.]*$/, 'State / province contains invalid characters')
    .transform(blankToNull)
    .optional();

/** Second line of the billing street address: apartment, suite, unit, building. Optional. */
const streetLine2Field = () =>
  z.string()
    .trim()
    .max(200, 'Apartment / suite must be at most 200 characters')
    .regex(/^[a-zA-ZÀ-ÖØ-öø-ÿ0-9\s,.'#\-/]*$/, 'Apartment / suite contains invalid characters')
    .transform(blankToNull)
    .optional();

/** Billing postal / ZIP code. Required in CA / US / GB (updateLocationSchema); blank clears a saved one. */
const billingPostalField = () =>
  z.string()
    .trim()
    .max(20)
    .regex(/^[a-zA-Z0-9\s\-]*$/, 'Enter a valid postal / ZIP code')
    .transform(blankToNull)
    .optional();

/** Any ISO 3166-1 alpha-2 country from COUNTRIES; upper-cased before checking. */
const countryField = () =>
  z.string({ required_error: 'Country is required' })
    .trim()
    .min(1, 'Country is required')
    .toUpperCase()
    .refine(isCountryCode, 'Choose a country from the list');

// ── Schemas ──────────────────────────────────────────────────────────────────

export const updateProfileSchema = z.object({
  firstName: nameField('First name').optional(),
  lastName: nameField('Last name').optional(),
  dateOfBirth: dobField,
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_]*$/,
      'Username must start with a letter and can only contain letters, numbers, and underscores',
    )
    .optional(),
  phone: phoneField.optional(),
  preferredCurrency: z.enum(['CAD', 'USD', 'GBP']).optional(),
  profilePicture: z.string().url('Must be a valid URL').optional(),
  /** ISO 3166-1 alpha-2 code of the buyer's billing country: any country (CA$ / £ / US$ by getUserCurrency) */
  buyerCountry: countryField().optional(),
  /** State / province / region of the billing address */
  buyerProvince: provinceField(),
  /** Buyer billing address fields */
  billingStreet: streetField().optional(),
  billingStreet2: streetLine2Field(),
  billingCity: placeField('City', 2, 100).optional(),
  billingPostalCode: billingPostalField(),
});

/** The billing address, as asked for at checkout and on the account page. */
export const updateLocationSchema = z.object({
  buyerCountry: countryField(),
  buyerProvince: provinceField(),
  billingStreet: streetField(),
  billingStreet2: streetLine2Field(),
  billingCity: placeField('City', 2, 100),
  billingPostalCode: billingPostalField(),
}).superRefine((data, ctx) => {
  // Same rule as hasBillingAddress, so a saved address is always complete.
  if (needsRegion(data.buyerCountry) && !data.buyerProvince) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'State / province is required', path: ['buyerProvince'] });
  }
  if (needsPostalCode(data.buyerCountry) && !data.billingPostalCode) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Postal / ZIP code is required', path: ['billingPostalCode'] });
  }
});

export const createAddressSchema = z.object({
  recipientName: nameField('Recipient name', 2, 100),
  recipientPhone: phoneField,
  street: streetField(),
  city: placeField('City', 2, 100),
  state: placeField('State', 2, 50),
  country: z.string().trim().default('Nigeria'),
  postalCode: postalField,
  isDefault: z.boolean().default(false),
  /**
   * Recipient dietary constraints — allergens and religious requirements.
   * SAFETY, not preference: they override substitution decisions entirely.
   * Optional so existing address forms keep working unchanged.
   */
  dietaryFlags: z.array(z.string().trim().min(2).max(40)).max(20).optional(),
  dietaryNotes: z.string().trim().max(500).optional(),
});

export const updateAddressSchema = createAddressSchema.partial();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;