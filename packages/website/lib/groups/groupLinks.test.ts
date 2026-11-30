import { describe, expect, it } from 'vitest';

import { groupInvitePath, groupInviteUrl } from './groupLinks';

import { readCampaign } from '@/lib/campaign/readCampaign';

const GROUP_ID = '6a1a0000-0000-4000-8000-0000000000a1';

describe('groupInviteUrl', () => {
  it('is the landing with the three UTM values', () => {
    expect(groupInviteUrl('https://x.test', 'K7M4QX9P', GROUP_ID)).toBe(
      `https://x.test/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=${GROUP_ID}`
    );
  });

  it('is read back as the campaign the site records', () => {
    const url = new URL(groupInviteUrl('https://x.test', 'K7M4QX9P', GROUP_ID));

    expect(readCampaign(url.search)).toMatchObject({
      utmSource: 'group',
      utmMedium: 'invite',
      utmCampaign: GROUP_ID,
    });
  });

  it('keeps the campaign within the 100 characters the site stores', () => {
    const url = new URL(groupInviteUrl('https://x.test', 'K7M4QX9P', GROUP_ID));

    expect(url.searchParams.get('utm_campaign')!.length).toBeLessThanOrEqual(100);
  });
});

describe('groupInvitePath', () => {
  it('is the landing address of a code', () => {
    expect(groupInvitePath('K7M4QX9P')).toBe('/group/K7M4QX9P');
  });
});
