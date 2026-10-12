import { describe, expect, it } from 'vitest';

import { cleanCampaign, readCampaign } from './readCampaign';

describe('readCampaign', () => {
  it('keeps a partner name, lowercased', () => {
    expect(readCampaign('?ref=Quarta-Pra-Uma')).toEqual({ ref: 'quarta-pra-uma' });
  });

  it.each(['a', 'x'.repeat(41), 'bad ref', 'bad_ref', 'semi;colon', ''])(
    'drops the partner name %j',
    (ref) => {
      expect(readCampaign(`?ref=${encodeURIComponent(ref)}`)).toBeNull();
    }
  );

  it('keeps trimmed UTM values up to 100 characters', () => {
    expect(
      readCampaign(
        '?utm_source=%20x%20&utm_medium=social&utm_campaign=beta-2026&utm_content=post-08'
      )
    ).toEqual({
      utmSource: 'x',
      utmMedium: 'social',
      utmCampaign: 'beta-2026',
      utmContent: 'post-08',
    });
    expect(readCampaign(`?utm_source=${'a'.repeat(101)}`)).toBeNull();
    expect(readCampaign('?utm_source=%20%20')).toBeNull();
  });

  it('gives nothing for an address without campaign values', () => {
    expect(readCampaign('')).toBeNull();
    expect(readCampaign('?page=2')).toBeNull();
  });
});

describe('cleanCampaign', () => {
  it('applies the same rules to values sent by a form', () => {
    expect(
      cleanCampaign({ ref: 'Parceiro-1', utmSource: ' x ', utmMedium: 'y'.repeat(101) })
    ).toEqual({
      ref: 'parceiro-1',
      utmSource: 'x',
    });
    expect(cleanCampaign({ ref: 'bad ref' })).toEqual({});
  });
});
