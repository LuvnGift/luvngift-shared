import { describe, it, expect } from 'vitest';
import { ERROR_PAGE_PATH, errorPageUrl, isKnownErrorPageCode, readErrorPageParams } from '../src';

const REF = '5f959e56-310a-4473-a3d1-68b3ffb2a0af';

describe('errorPageUrl', () => {
  it('points at the web error page with the code and reference', () => {
    const url = new URL(errorPageUrl('https://staging.luvngift.com', { code: 'INVOICE_UNAVAILABLE', ref: REF }));
    expect(url.origin).toBe('https://staging.luvngift.com');
    expect(url.pathname).toBe(ERROR_PAGE_PATH);
    expect(url.searchParams.get('code')).toBe('INVOICE_UNAVAILABLE');
    expect(url.searchParams.get('ref')).toBe(REF);
  });

  it('leaves off anything that is not the expected shape', () => {
    const url = new URL(errorPageUrl('https://luvngift.com', { code: '<script>', ref: 'short' }));
    expect(url.search).toBe('');
  });

  it('ignores a path or query already on the origin', () => {
    const url = new URL(errorPageUrl('https://luvngift.com/some/path?x=1', { code: 'NOT_FOUND' }));
    expect(url.pathname).toBe('/error');
    expect(url.searchParams.get('x')).toBeNull();
  });
});

describe('readErrorPageParams', () => {
  it('reads a valid code and reference', () => {
    expect(readErrorPageParams({ code: 'INVOICE_LINK_EXPIRED', ref: REF })).toEqual({ code: 'INVOICE_LINK_EXPIRED', ref: REF });
  });

  it('drops injected text, repeated values and missing ones', () => {
    expect(readErrorPageParams({ code: 'Your account is suspended, call 555', ref: ['a', 'b'] })).toEqual({ code: null, ref: null });
    expect(readErrorPageParams({})).toEqual({ code: null, ref: null });
  });
});

describe('isKnownErrorPageCode', () => {
  it('knows the invoice codes only', () => {
    expect(isKnownErrorPageCode('INVOICE_UNAVAILABLE')).toBe(true);
    expect(isKnownErrorPageCode('SOMETHING_ELSE')).toBe(false);
    expect(isKnownErrorPageCode(null)).toBe(false);
  });
});
