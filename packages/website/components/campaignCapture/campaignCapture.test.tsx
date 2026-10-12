// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CampaignCapture } from './campaignCapture';

import { loadCampaign } from '@/lib/campaign/campaignStore';

afterEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('CampaignCapture', () => {
  it('keeps the campaign of the page that was opened', () => {
    window.history.replaceState(null, '', '/partners?ref=quarta-pra-uma&utm_medium=podcast');

    render(<CampaignCapture />);

    expect(loadCampaign()).toEqual({ ref: 'quarta-pra-uma', utmMedium: 'podcast' });
  });

  it('leaves the earlier campaign when a page has none', () => {
    window.history.replaceState(null, '', '/?ref=quarta-pra-uma');
    render(<CampaignCapture />);
    window.history.replaceState(null, '', '/');

    render(<CampaignCapture />);

    expect(loadCampaign()).toEqual({ ref: 'quarta-pra-uma' });
  });
});
