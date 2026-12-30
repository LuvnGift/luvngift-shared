import { z } from 'zod';

/**
 * Path parameter validation schemas - used across all API routes
 */

/**
 * A row id: Prisma's cuid, or a UUID. Rows the app creates get cuids, but
 * rows a migration inserts get Postgres `gen_random_uuid()` (the seeded
 * catalogue categories, for one). Accepting only cuids made those rows
 * impossible to edit or delete from admin ("Invalid ID format").
 */
const rowId = z.string()
  .trim()
  .refine(
    (v) => z.string().cuid().safeParse(v).success || z.string().uuid().safeParse(v).success,
    'Invalid ID format',
  );

// Single ID parameter validation
export const idParamSchema = z.object({
  id: rowId,
});

// Slug parameter validation (for occasions, bundles, etc.)
export const slugParamSchema = z.object({
  slug: z.string()
    .min(1, 'Slug cannot be empty')
    .max(100, 'Slug is too long')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug must contain only lowercase letters, numbers, and hyphens',
    ),
});

// Common pagination query parameters
export const paginationSchema = z.object({
  page: z.coerce
    .number()
    .int('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .optional()
    .default(1),
  limit: z.coerce
    .number()
    .int('Limit must be an integer')
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .optional()
    .default(10),
});

// Search/filter with pagination
export const searchPaginationSchema = paginationSchema.extend({
  search: z.string()
    .max(100, 'Search term is too long')
    .optional(),
  sort: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type IdParam = z.infer<typeof idParamSchema>;
export type SlugParam = z.infer<typeof slugParamSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type SearchPaginationInput = z.infer<typeof searchPaginationSchema>;
