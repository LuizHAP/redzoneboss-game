import { describe, expect, it } from 'vitest';

import { assertLocalSupabase } from './assertLocalSupabase';

describe('assertLocalSupabase', () => {
  it.each(['http://127.0.0.1:54421', 'http://localhost:54421', 'http://[::1]:54421'])(
    'lets the site start against the Supabase on this machine at %s',
    (url) => {
      expect(() => assertLocalSupabase({ NEXT_PUBLIC_SUPABASE_URL: url })).not.toThrow();
    }
  );

  it('refuses the real project, so a local signup never lands in production', () => {
    expect(() =>
      assertLocalSupabase({ NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefgh.supabase.co' })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL points to abcdefgh\.supabase\.co/);
  });

  it.each([undefined, ''])('refuses to start without a Supabase address (%j)', (url) => {
    expect(() => assertLocalSupabase({ NEXT_PUBLIC_SUPABASE_URL: url })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL is not set/
    );
  });

  it('refuses an address that is not a URL', () => {
    expect(() => assertLocalSupabase({ NEXT_PUBLIC_SUPABASE_URL: 'local' })).toThrow(
      /not a valid URL/
    );
  });
});
