import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GroupsViewTracker } from './groupsViewTracker';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('GroupsViewTracker', () => {
  it('sends feature_used for groups once, even when React runs its effect twice', () => {
    render(
      <StrictMode>
        <GroupsViewTracker />
      </StrictMode>
    );

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'groups' });
  });
});
