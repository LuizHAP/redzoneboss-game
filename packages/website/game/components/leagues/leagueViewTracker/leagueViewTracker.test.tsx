import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { LeagueViewTracker } from './leagueViewTracker';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

describe('the league view tracker', () => {
  it('sends feature_used for the friends league once per view', () => {
    render(
      <StrictMode>
        <LeagueViewTracker />
      </StrictMode>
    );

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'friends_league' });
  });
});
