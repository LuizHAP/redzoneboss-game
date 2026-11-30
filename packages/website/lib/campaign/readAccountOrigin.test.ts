import { describe, expect, it } from 'vitest';

import { cleanAccountOrigin, readAccountOrigin } from './readAccountOrigin';

const OWN = 'redzoneboss.com';

describe("the first visit's origin read from the address", () => {
  it('keeps the campaign of the address', () => {
    expect(
      readAccountOrigin('?utm_source=x&utm_medium=social&utm_campaign=perfil', '', OWN)
    ).toEqual({ utmSource: 'x', utmMedium: 'social', utmCampaign: 'perfil', referrerDomain: null });
  });

  it("keeps a group invite link's campaign, with the group id as the campaign", () => {
    expect(
      readAccountOrigin(
        '?utm_source=group&utm_medium=invite&utm_campaign=2f8c1d7e-0000-4000-8000-000000000001',
        '',
        OWN
      )
    ).toEqual({
      utmSource: 'group',
      utmMedium: 'invite',
      utmCampaign: '2f8c1d7e-0000-4000-8000-000000000001',
      referrerDomain: null,
    });
  });

  it("lets a partner's ref win over utm_source", () => {
    expect(readAccountOrigin('?ref=quarta-pra-uma&utm_source=x', '', OWN)).toMatchObject({
      utmSource: 'quarta-pra-uma',
    });
  });

  it('drops a value that looks like an email', () => {
    expect(readAccountOrigin('?utm_source=a@b.com&utm_medium=social', '', OWN)).toMatchObject({
      utmSource: null,
      utmMedium: 'social',
    });
  });

  it('drops a blank or over-long utm_source', () => {
    expect(readAccountOrigin('?utm_source=%20&utm_medium=social', '', OWN)).toMatchObject({
      utmSource: null,
    });
    expect(
      readAccountOrigin(`?utm_source=${'a'.repeat(101)}&utm_medium=social`, '', OWN)
    ).toMatchObject({ utmSource: null });
  });

  it("keeps another site's domain as the referrer, never the full address", () => {
    expect(readAccountOrigin('', 'https://t.co/abc?x=1', OWN)).toEqual({
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      referrerDomain: 't.co',
    });
  });

  it.each([
    'https://redzoneboss.com/partners',
    'https://www.redzoneboss.com/',
    `https://${OWN}/play`,
    'http://localhost:3000/',
  ])("keeps no referrer for the site's own address %s", (referrer) => {
    expect(readAccountOrigin('?utm_source=x', referrer, OWN)).toMatchObject({
      referrerDomain: null,
    });
  });

  it('is nothing without a campaign and without a referrer', () => {
    expect(readAccountOrigin('', '', OWN)).toBeNull();
  });
});

describe('the origin checked again on the server', () => {
  const origin = {
    utmSource: 'x',
    utmMedium: 'social',
    utmCampaign: 'perfil',
    referrerDomain: 't.co',
  };

  it('keeps a clean origin', () => {
    expect(cleanAccountOrigin(origin)).toEqual(origin);
  });

  it.each([null, 'x', 42, ['x']])('rejects %s', (values) => {
    expect(cleanAccountOrigin(values)).toBeNull();
  });

  it('drops an over-long value, an email and a domain that is not a host name', () => {
    expect(
      cleanAccountOrigin({
        ...origin,
        utmSource: 'a'.repeat(101),
        utmMedium: 'me@example.com',
        referrerDomain: 'https://t.co/abc',
      })
    ).toEqual({ utmSource: null, utmMedium: null, utmCampaign: 'perfil', referrerDomain: null });
  });

  it('drops a domain that is an IP address', () => {
    expect(cleanAccountOrigin({ ...origin, referrerDomain: '10.0.0.1' })).toEqual({
      ...origin,
      referrerDomain: null,
    });
  });

  it('is nothing when no field is left', () => {
    expect(cleanAccountOrigin({ utmSource: 'a@b.c', referrerDomain: 'not a host' })).toBeNull();
  });
});
