import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GameAnalyticsIdentity } from './gameAnalyticsIdentity';

const auth = { user: null as { id: string } | null };
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));

const identifyPlayer = vi.fn();
const forgetPlayer = vi.fn();
vi.mock('@game/lib/analytics/gameAnalytics', () => ({
  identifyPlayer: (id: string) => identifyPlayer(id),
  forgetPlayer: () => forgetPlayer(),
}));

beforeEach(() => {
  auth.user = null;
  identifyPlayer.mockReset();
  forgetPlayer.mockReset();
});

describe("the game's analytics identity", () => {
  it('names the signed-in account by its id once, and lets go of it on sign-out', () => {
    const { rerender } = render(<GameAnalyticsIdentity />);
    expect(identifyPlayer).not.toHaveBeenCalled();

    auth.user = { id: 'auth-user-1' };
    rerender(<GameAnalyticsIdentity />);
    rerender(<GameAnalyticsIdentity />);
    expect(identifyPlayer).toHaveBeenCalledTimes(1);
    expect(identifyPlayer).toHaveBeenCalledWith('auth-user-1');

    auth.user = null;
    rerender(<GameAnalyticsIdentity />);
    expect(forgetPlayer).toHaveBeenCalledTimes(1);
  });
});
