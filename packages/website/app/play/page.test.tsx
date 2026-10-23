import { describe, expect, it, vi } from 'vitest';

import GameEntryPage from './page';

const verifyPlayer = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => false }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

describe('the game entry', () => {
  it('sends a visitor without a session to sign in', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/login'));
  });

  it('sends a player without a career to choose a franchise', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('sends a player with a career to its Central', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  // While the game is closed to the public, an account off the invite list meets the not-found page.
  it('answers a player off the invite list with the not-found page while the game is closed', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: false,
    });

    await expect(GameEntryPage()).rejects.toEqual(
      expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    );
  });
});
