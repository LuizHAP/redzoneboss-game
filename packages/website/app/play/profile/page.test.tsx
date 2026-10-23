import { beforeEach, describe, expect, it, vi } from 'vitest';

import ProfilePage from './page';

const verifyPlayer = vi.fn();
const getProfile = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/me/getProfile', () => ({ getProfile: (p: unknown) => getProfile(p) }));
vi.mock('@game/screens/profileScreen/profileScreen', () => ({ ProfileScreen: () => null }));

describe('the profile page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in, back to the profile after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(ProfilePage()).rejects.toEqual(
      expect.objectContaining({
        digest: expect.stringContaining(';/play/login?returnUrl=%2Fplay%2Fprofile;'),
      })
    );
    expect(getProfile).not.toHaveBeenCalled();
  });

  it("hands the screen the signed-in player's profile, read on the server", async () => {
    const player = { authUserId: 'u', userId: 'u', teamId: null, invited: true };
    verifyPlayer.mockResolvedValue(player);
    getProfile.mockResolvedValue({ user: { id: 'u' } });

    const page = await ProfilePage();

    expect(getProfile).toHaveBeenCalledWith(player);
    expect(page.props).toEqual({ profile: { user: { id: 'u' } } });
  });
});
