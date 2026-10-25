import { describe, expect, it, vi } from 'vitest';

import UsernamePage from './page';

const requirePlayer = vi.fn();
vi.mock('@game/server/session/requirePlayer', () => ({
  requirePlayer: (returnUrl: string) => requirePlayer(returnUrl),
}));
vi.mock('@game/server/data/me/getProfile', () => ({
  getProfile: async () => ({ user: { username: 'coach' } }),
}));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

const player = (usernameChosen: boolean) => ({
  authUserId: 'u',
  userId: 'u',
  teamId: null,
  career: null,
  invited: true,
  admin: false,
  usernameChosen,
});

describe('the username step', () => {
  it('asks a provider account for its name, offering the one made from its email', async () => {
    requirePlayer.mockResolvedValue(player(false));

    const page = await UsernamePage({
      searchParams: Promise.resolve({ returnUrl: '/play/roster' }),
    });

    expect(requirePlayer).toHaveBeenCalledWith('/play/username');
    expect(page.props).toEqual({ username: 'coach', returnUrl: '/play/roster' });
  });

  it('sends a player who already chose a name on into the game', async () => {
    requirePlayer.mockResolvedValue(player(true));

    await expect(UsernamePage({ searchParams: Promise.resolve({}) })).rejects.toEqual(
      redirectTo('/play')
    );
  });
});
