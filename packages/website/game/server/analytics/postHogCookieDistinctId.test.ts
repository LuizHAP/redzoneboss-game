import { describe, expect, it } from 'vitest';

import { postHogCookieDistinctId } from './postHogCookieDistinctId';

function cookie(key: string, state: unknown): string {
  return `ph_${key}_posthog=${encodeURIComponent(JSON.stringify(state))}`;
}

describe("reading the player from PostHog's cookie", () => {
  it('returns the distinct id stored for the site key', () => {
    const header = `sb-auth=abc; ${cookie('phc_site', { distinct_id: 'auth-1', $sesid: [] })}; theme=dark`;

    expect(postHogCookieDistinctId(header, 'phc_site')).toBe('auth-1');
  });

  it("ignores another project's cookie", () => {
    expect(postHogCookieDistinctId(cookie('phc_other', { distinct_id: 'x' }), 'phc_site')).toBe(
      undefined
    );
  });

  it('reads a header split in several lines', () => {
    const header = ['theme=dark', cookie('phc_site', { distinct_id: 'auth-2' })];

    expect(postHogCookieDistinctId(header, 'phc_site')).toBe('auth-2');
  });

  it('gives up on a cookie it cannot read', () => {
    expect(postHogCookieDistinctId('ph_phc_site_posthog=%7Bbroken', 'phc_site')).toBe(undefined);
    expect(postHogCookieDistinctId(cookie('phc_site', { distinct_id: 42 }), 'phc_site')).toBe(
      undefined
    );
  });

  it('returns nothing without cookies', () => {
    expect(postHogCookieDistinctId(undefined, 'phc_site')).toBe(undefined);
  });
});
