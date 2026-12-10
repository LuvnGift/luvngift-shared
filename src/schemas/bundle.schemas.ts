import { z } from 'zod';
import { BUNDLE_LINES_MAX, BUNDLE_LINE_QUANTITY_MAX } from '../rules/bundle-edit';

export const faqSchema = z.object({
  question: z.string().trim().min(3, 'Question is too short').max(300),
  answer: z.string().trim().min(3, 'Answer is too short').max(1500),
});

export const createBundleSchema = z.object({
  occasionId: z.string().min(1, 'Occasion is required'),
  name: z
    .string()
    .trim()
    .min(3, 'Bundle name must be at least 3 characters')
    .max(100, 'Bundle name must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be at most 2000 characters'),
  price: z.number().int().positive('Price must be a positive integer (in smallest currency unit)'),
  currency: z.enum(['CAD', 'USD', 'GBP']),
  estimatedDeliveryDays: z
    .number()
    .int()
    .positive()
    .max(30, 'Estimated delivery cannot exceed 30 days'),
  images: z.array(z.string().url('Each image must be a valid URL')).min(1).max(10),
  items: z.array(z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Item name must be at least 2 characters')
      .max(100),
    description: z.string().trim().max(500).optional(),
    quantity: z.number().int().positive('Quantity must be a positive integer'),
  })).min(1, 'At least one item is required'),
  // SEO content (optional) — rich copy rendered on the public bundle page.
  seoBody: z.string().trim().max(5000).optional(),
  faqs: z.array(faqSchema).max(20).optional(),
});

export const updateBundleSchema = createBundleSchema.partial();

/**
 * A customer's edit of a bundle: catalogue items and quantities only. The text
 * customers read comes from the bundle or the catalogue, never from them. The
 * admin-set per-item limit is enforced by the API on top of this cap.
 */
export const editedBundleLinesSchema = z
  .array(
    z.object({
      customItemId: z.string().cuid('Unknown item'),
      quantity: z.number().int().min(1, 'Quantity must be at least 1').max(BUNDLE_LINE_QUANTITY_MAX),
    }),
  )
  .min(1, 'Keep at least one item in the bundle')
  .max(BUNDLE_LINES_MAX, `A bundle can hold at most ${BUNDLE_LINES_MAX} different items`)
  .refine(
    (lines) => new Set(lines.map((l) => l.customItemId)).size === lines.length,
    'Each item can appear once: change its quantity instead',
  );

/** Price an edited bundle before checkout. `state`: the recipient's, to check availability. */
export const bundleQuoteSchema = z.object({
  items: editedBundleLinesSchema,
  state: z.string().trim().min(2).max(50).optional(),
});

export type EditedBundleLine = z.infer<typeof editedBundleLinesSchema>[number];
export type BundleQuoteInput = z.infer<typeof bundleQuoteSchema>;

export const createOccasionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Occasion name must be at least 2 characters')
    .max(100)
    .regex(
      /^[a-zA-ZÀ-ÖØ-öø-ÿ0-9'\-\s&]+$/,
      'Occasion name contains invalid characters',
    ),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(1000),
  image: z.string().url('Must be a valid URL').optional(),
  // SEO content (optional) — rich copy rendered on the public occasion page.
  seoIntro: z.string().trim().max(5000).optional(),
  highlights: z.array(z.string().trim().min(2).max(200)).max(12).optional(),
  faqs: z.array(faqSchema).max(20).optional(),
});

export const updateOccasionSchema = createOccasionSchema.partial();

export const createCustomItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Item name must be at least 2 characters')
    .max(100),
  description: z.string().trim().max(500).optional(),
  price: z.number().int().positive('Price must be a positive integer (in smallest currency unit)'),
  currency: z.enum(['CAD', 'USD', 'GBP']),
  category: z
    .string()
    .trim()
    .min(2, 'Category is required')
    .max(50)
    .regex(/^[a-zA-Z0-9\s\-&]+$/, 'Category contains invalid characters'),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
});

export const updateCustomItemSchema = createCustomItemSchema.partial();

export type CreateBundleInput = z.infer<typeof createBundleSchema>;
export type CreateOccasionInput = z.infer<typeof createOccasionSchema>;
export type CreateCustomItemInput = z.infer<typeof createCustomItemSchema>;
// Note: the `Faq` type is exported from ./types to avoid a duplicate export.