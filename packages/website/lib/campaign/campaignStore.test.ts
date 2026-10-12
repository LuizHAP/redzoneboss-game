// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadCampaign, saveCampaign } from './campaignStore';

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('campaignStore', () => {
  it('keeps the visit campaign, the most recent one winning', () => {
    saveCampaign({ ref: 'primeiro' });
    saveCampaign({ utmSource: 'x' });

    expect(loadCampaign()).toEqual({ utmSource: 'x' });
  });

  it('gives an empty campaign when nothing was saved', () => {
    expect(loadCampaign()).toEqual({});
  });

  it('gives an empty campaign when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => saveCampaign({ ref: 'parceiro' })).not.toThrow();
    expect(loadCampaign()).toEqual({});
  });

  it('ignores a stored value that is not a campaign', () => {
    sessionStorage.setItem('rzb-campaign', '{"ref":"Bad Ref!","utmSource":42}');

    expect(loadCampaign()).toEqual({});
  });
});
