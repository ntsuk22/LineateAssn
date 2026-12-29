import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const DATABASE_URL = 'postgresql://user:password@localhost:5432/shop';

describe('validateEnv', () => {
  it('uses port 3000 by default', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({ DATABASE_URL, API_PORT: 3000 });
  });

  it('converts the port to a number', () => {
    expect(validateEnv({ DATABASE_URL, API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  it('names the missing setting', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnv({ DATABASE_URL, API_PORT: 'abc' })).toThrow(/API_PORT/);
  });
});
