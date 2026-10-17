import { describe, expect, it, vi } from 'vitest';

import GameEntryPage from './page';

const verifyPlayer = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });

describe('the game entry', () => {
  it('sends a visitor without a session to sign in', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/login'));
  });

  it('sends a player without a franchise to choose one', async () => {
    verifyPlayer.mockResolvedValue({ authUserId: 'u', userId: 'u', teamId: null });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('sends a player with a franchise to the Central', async () => {
    verifyPlayer.mockResolvedValue({ authUserId: 'u', userId: 'u', teamId: 'GB' });

    await expect(GameEntryPage()).rejects.toEqual(redirectTo('/play/dashboard'));
  });
});
