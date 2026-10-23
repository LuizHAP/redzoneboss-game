import posthog from 'posthog-js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { forgetPlayer, identifyPlayer, trackGameEvent } from './gameAnalytics';

vi.mock('posthog-js', () => ({
  default: { __loaded: false, capture: vi.fn(), identify: vi.fn(), reset: vi.fn() },
}));

afterEach(() => {
  posthog.__loaded = false;
  vi.clearAllMocks();
});

describe("the game's analytics", () => {
  it('sends the event, and names the player by the account id, once PostHog is loaded', () => {
    posthog.__loaded = true;

    trackGameEvent('week_advanced', { week: 3 });
    identifyPlayer('auth-user-1');
    forgetPlayer();

    expect(posthog.capture).toHaveBeenCalledWith('week_advanced', { week: 3 });
    expect(posthog.identify).toHaveBeenCalledWith('auth-user-1');
    expect(posthog.reset).toHaveBeenCalledOnce();
  });

  it('does nothing where PostHog has no key and never loaded', () => {
    trackGameEvent('game_login');
    identifyPlayer('auth-user-1');

    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.identify).not.toHaveBeenCalled();
  });
});
