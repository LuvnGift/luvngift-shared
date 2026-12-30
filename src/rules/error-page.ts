/**
 * The web's error page, for a browser the API sends somewhere it cannot render
 * a JSON answer: a link opened as a page (an invoice download) whose request
 * failed. The API redirects to `errorPageUrl(...)`; the web reads it back with
 * `readErrorPageParams`. Only a code and a request id travel, both checked
 * against a strict shape, so the page never shows text a link could inject.
 */

export const ERROR_PAGE_PATH = '/error';

/** Codes the page has its own wording for; any other valid code gets the generic message. */
export const ERROR_PAGE_CODES = ['INVOICE_UNAVAILABLE', 'INVOICE_LINK_EXPIRED', 'TOO_MANY_REQUESTS'] as const;
export type KnownErrorPageCode = (typeof ERROR_PAGE_CODES)[number];

/** An API error code: SCREAMING_SNAKE_CASE. */
const CODE_SHAPE = /^[A-Z][A-Z0-9_]{1,47}$/;
/** A request id, as the API's request-context middleware accepts one. */
const REF_SHAPE = /^[A-Za-z0-9_-]{8,64}$/;

export interface ErrorPageParams {
  /** The API error code, or null when missing or malformed. */
  code: string | null;
  /** The request id to quote to support, or null. */
  ref: string | null;
}

const clean = (value: unknown, shape: RegExp): string | null =>
  typeof value === 'string' && shape.test(value) ? value : null;

/** The error page on `origin` (the web app), with the code and request id. Invalid values are left off. */
export function errorPageUrl(origin: string, params: { code: string; ref?: string | null }): string {
  const url = new URL(ERROR_PAGE_PATH, origin);
  const code = clean(params.code, CODE_SHAPE);
  const ref = clean(params.ref, REF_SHAPE);
  if (code) url.searchParams.set('code', code);
  if (ref) url.searchParams.set('ref', ref);
  return url.toString();
}

/** What the page may show from its query string. A repeated or malformed value is dropped. */
export function readErrorPageParams(query: { code?: unknown; ref?: unknown }): ErrorPageParams {
  return { code: clean(query.code, CODE_SHAPE), ref: clean(query.ref, REF_SHAPE) };
}

export function isKnownErrorPageCode(code: string | null): code is KnownErrorPageCode {
  return code !== null && (ERROR_PAGE_CODES as readonly string[]).includes(code);
}
