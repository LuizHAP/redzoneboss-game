import { describe, expect, it } from 'vitest';

import { signupOrigin } from './signupOrigin';

describe('signupOrigin', () => {
  it('names the partner first', () => {
    expect(signupOrigin({ ref: 'quarta-pra-uma', utmSource: 'x', utmMedium: 'social' })).toEqual({
      source: 'quarta-pra-uma',
      utmMedium: 'social',
      utmCampaign: null,
      utmContent: null,
    });
  });

  it('falls back to the UTM source', () => {
    expect(
      signupOrigin({ utmSource: 'x', utmCampaign: 'beta-2026', utmContent: 'post-08' })
    ).toEqual({
      source: 'x',
      utmMedium: null,
      utmCampaign: 'beta-2026',
      utmContent: 'post-08',
    });
  });

  it('keeps website without campaign data', () => {
    expect(signupOrigin({})).toEqual({
      source: 'website',
      utmMedium: null,
      utmCampaign: null,
      utmContent: null,
    });
  });
});
