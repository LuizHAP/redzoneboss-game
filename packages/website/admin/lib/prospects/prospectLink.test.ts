import { describe, expect, it } from 'vitest';

import { PROSPECT_CAMPAIGN, buildProspectLink } from './prospectLink';
import { PROSPECT_CHANNELS } from './prospectValues';

import { readCampaign } from '@/lib/campaign/readCampaign';
import { signupOrigin } from '@/lib/campaign/signupOrigin';
import { SITE_CONFIG } from '@/lib/constants';

describe('buildProspectLink', () => {
  it('builds the link in the agreed order', () => {
    expect(buildProspectLink('quarta-pra-uma', 'reddit', 'https://redzoneboss.com')).toBe(
      'https://redzoneboss.com/?ref=quarta-pra-uma&utm_source=quarta-pra-uma&utm_medium=reddit&utm_campaign=prospeccao'
    );
  });

  it('carries the ref as utm_source', () => {
    const params = new URL(buildProspectLink('forum-a', 'forum')).searchParams;

    expect(params.get('utm_source')).toBe('forum-a');
  });

  it('uses the channel as utm_medium, X included', () => {
    for (const channel of PROSPECT_CHANNELS) {
      expect(new URL(buildProspectLink('some-ref', channel)).searchParams.get('utm_medium')).toBe(
        channel
      );
    }
  });

  it('reads back through readCampaign and signupOrigin', () => {
    for (const channel of PROSPECT_CHANNELS) {
      const search = new URL(buildProspectLink('reddit-gm', channel)).search;

      expect(signupOrigin(readCampaign(search)!)).toEqual({
        source: 'reddit-gm',
        utmMedium: channel,
        utmCampaign: PROSPECT_CAMPAIGN,
        utmContent: null,
      });
    }
  });

  it("defaults to the site's address", () => {
    expect(buildProspectLink('forum-a', 'forum').startsWith(`${SITE_CONFIG.url}/?ref=`)).toBe(true);
  });
});
