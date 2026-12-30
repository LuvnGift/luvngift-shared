import { describe, it, expect } from 'vitest';
import { idParamSchema } from '../src';

const ok = (id: string) => idParamSchema.safeParse({ id }).success;

describe('idParamSchema', () => {
  it('accepts a cuid (rows the app creates)', () => {
    expect(ok('clx2k9y0z0000abcd1234efgh')).toBe(true);
  });

  it('accepts a UUID (rows a migration seeded with gen_random_uuid)', () => {
    expect(ok('3f8a2c1e-9b4d-4e6f-a1b2-c3d4e5f60718')).toBe(true);
  });

  it('trims before checking', () => {
    expect(idParamSchema.parse({ id: ' 3f8a2c1e-9b4d-4e6f-a1b2-c3d4e5f60718 ' }).id).toBe(
      '3f8a2c1e-9b4d-4e6f-a1b2-c3d4e5f60718',
    );
  });

  it('still refuses anything else', () => {
    for (const bad of ['', '123', 'not an id', "x' OR 1=1 --", '../etc/passwd', 'c ab cd ef gh']) {
      const r = idParamSchema.safeParse({ id: bad });
      expect(r.success).toBe(false);
    }
    expect(idParamSchema.safeParse({ id: '123' }).error?.issues[0].message).toBe('Invalid ID format');
  });
});
