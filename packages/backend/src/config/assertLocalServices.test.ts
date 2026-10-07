import { describe, expect, it } from 'vitest';

import { assertLocalServices } from './assertLocalServices';

const LOCAL = {
  NODE_ENV: 'development',
  SUPABASE_URL: 'http://127.0.0.1:54421',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54422/postgres',
};

const refusal = (variable: string, host: string) =>
  `Refusing to start: ${variable} points to ${host}, not to this machine. Set the local value in .env.development.local.`;

describe('assertLocalServices', () => {
  it('lets the backend start when both services are on this machine', () => {
    for (const host of ['localhost', '127.0.0.1', '[::1]']) {
      expect(() =>
        assertLocalServices({
          ...LOCAL,
          SUPABASE_URL: `http://${host}:54421`,
          DATABASE_URL: `postgresql://postgres:postgres@${host}:54422/postgres`,
        })
      ).not.toThrow();
    }
  });

  it('refuses the real auth service, naming SUPABASE_URL', () => {
    expect(() =>
      assertLocalServices({ ...LOCAL, SUPABASE_URL: 'https://abcdefgh.supabase.co' })
    ).toThrow(refusal('SUPABASE_URL', 'abcdefgh.supabase.co'));
  });

  it('refuses a remote database, naming DATABASE_URL', () => {
    expect(() =>
      assertLocalServices({
        ...LOCAL,
        DATABASE_URL: 'postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres',
      })
    ).toThrow(refusal('DATABASE_URL', 'db.abcdefgh.supabase.co'));
  });

  it('refuses to start without a setting, naming it', () => {
    expect(() => assertLocalServices({ ...LOCAL, DATABASE_URL: undefined })).toThrow(
      'Refusing to start: DATABASE_URL is not set. Set the local value in .env.development.local.'
    );
  });

  it('when NODE_ENV is not set, checks as in development', () => {
    expect(() =>
      assertLocalServices({ ...LOCAL, NODE_ENV: undefined, SUPABASE_URL: 'https://x.supabase.co' })
    ).toThrow(refusal('SUPABASE_URL', 'x.supabase.co'));
  });

  it.each(['production', 'test'])('checks nothing when NODE_ENV is %s', (nodeEnv) => {
    expect(() =>
      assertLocalServices({ NODE_ENV: nodeEnv, SUPABASE_URL: 'https://x.supabase.co' })
    ).not.toThrow();
  });
});
