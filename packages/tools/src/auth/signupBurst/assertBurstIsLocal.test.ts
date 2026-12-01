import { describe, expect, it } from 'vitest';

import { assertBurstIsLocal } from './assertBurstIsLocal';

const LOCAL = {
  SUPABASE_URL: 'http://127.0.0.1:54421',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54422/postgres',
};
const REAL = {
  SUPABASE_URL: 'https://abcdefgh.supabase.co',
  DATABASE_URL: 'postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres',
};

describe('assertBurstIsLocal', () => {
  it('lets the burst run against the Supabase on this machine', () => {
    expect(() => assertBurstIsLocal(LOCAL)).not.toThrow();
  });

  it.each(['production', 'test', undefined])(
    'refuses the real project whatever NODE_ENV says (%s)',
    (mode) => {
      expect(() => assertBurstIsLocal({ ...REAL, NODE_ENV: mode })).toThrow(/Refusing to start/);
      expect(() =>
        assertBurstIsLocal({ ...LOCAL, DATABASE_URL: REAL.DATABASE_URL, NODE_ENV: mode })
      ).toThrow(/DATABASE_URL/);
    }
  );

  it('refuses when an address is missing', () => {
    expect(() =>
      assertBurstIsLocal({ DATABASE_URL: LOCAL.DATABASE_URL, NODE_ENV: 'test' })
    ).toThrow(/SUPABASE_URL is not set/);
  });
});
