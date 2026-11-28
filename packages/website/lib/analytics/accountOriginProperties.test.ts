import { describe, expect, it } from 'vitest';

import { accountOriginProperties } from './accountOriginProperties';

describe("the account's origin as event properties", () => {
  it('sends four nulls without an origin', () => {
    expect(accountOriginProperties(null)).toEqual({
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      referrer_domain: null,
    });
  });

  it('sends the four fields, and only them', () => {
    expect(
      accountOriginProperties({
        utmSource: 'x',
        utmMedium: 'social',
        utmCampaign: 'perfil',
        referrerDomain: 't.co',
      })
    ).toEqual({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'perfil',
      referrer_domain: 't.co',
    });
  });
});
