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
      admin: false,
      usernameChosen: true,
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
      admin: false,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });

  it('sends an account neither invited nor admin to the maintenance page while the game is closed', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: false,
      admin: false,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/maintenance'));
  });

  it('lets an admin in while the game is closed', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: false,
      admin: true,
      usernameChosen: true,
    });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('asks an account a provider made to choose its username before anything else', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: null,
      career: null,
      invited: true,
      admin: false,
      usernameChosen: false,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play/roster' }) })
    ).rejects.toEqual(redirectTo('/play/username?returnUrl=%2Fplay%2Froster'));
  });

  it('returns a player to the game page they signed in from', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play/roster' }) })
    ).rejects.toEqual(redirectTo('/play/roster'));
  });

  it('ignores a return address outside the game, or the entry itself', async () => {
    verifyPlayer.mockResolvedValue({
      authUserId: 'u',
      userId: 'u',
      teamId: 'GB',
      career: { id: 'c', teamId: 'GB', seasonId: 's' },
      invited: true,
      admin: false,
      usernameChosen: true,
    });

    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: 'https://evil.test/' }) })
    ).rejects.toEqual(redirectTo('/play/dashboard'));
    await expect(
      GameEntryPage({ searchParams: Promise.resolve({ returnUrl: '/play' }) })
    ).rejects.toEqual(redirectTo('/play/dashboard'));
  });
});
