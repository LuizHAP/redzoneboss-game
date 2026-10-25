import posthog from 'posthog-js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { forgetPlayer, identifyPlayer } from './gameAnalytics';

vi.mock('posthog-js', () => ({
  default: { __loaded: false, identify: vi.fn(), reset: vi.fn() },
}));

afterEach(() => {
  posthog.__loaded = false;
  vi.clearAllMocks();
});

describe("the game's analytics", () => {
  it('names the player by the account id, and forgets them, once PostHog is loaded', () => {
    posthog.__loaded = true;

    identifyPlayer('auth-user-1');
    forgetPlayer();

    expect(posthog.identify).toHaveBeenCalledWith('auth-user-1');
    expect(posthog.reset).toHaveBeenCalledOnce();
  });

  it('does nothing where PostHog has no key and never loaded', () => {
    identifyPlayer('auth-user-1');
    forgetPlayer();

    expect(posthog.identify).not.toHaveBeenCalled();
    expect(posthog.reset).not.toHaveBeenCalled();
  });
});
