import { describe, expect, it } from 'vitest';
import { DELIVERY_PROOF_SOURCES, DELIVERY_PROOF_SOURCE_LABEL, PARTNER_PROOF_SOURCES } from '../src';

describe('delivery proof sources', () => {
  it('labels every source', () => {
    for (const s of DELIVERY_PROOF_SOURCES) expect(DELIVERY_PROOF_SOURCE_LABEL[s]).toBeTruthy();
  });
  it('never lets a partner claim an admin upload', () => {
    expect(PARTNER_PROOF_SOURCES).not.toContain('ADMIN');
  });
});
