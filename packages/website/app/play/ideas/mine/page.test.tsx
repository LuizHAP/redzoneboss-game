import { beforeEach, describe, expect, it, vi } from 'vitest';

import MyIdeasPage from './page';

const verifyPlayer = vi.fn();
const getMyIdeas = vi.fn();
let open = true;
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => open }));
vi.mock('@game/server/data/ideas/getMyIdeas', () => ({
  getMyIdeas: (player: unknown) => getMyIdeas(player),
}));
vi.mock('@game/screens/myIdeasScreen/myIdeasScreen', () => ({ MyIdeasScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const player = {
  authUserId: 'u',
  userId: 'u',
  teamId: null,
  career: null,
  invited: true,
  admin: false,
};
const data = { ideas: [], quota: { used: 0, limit: 3, nextSlotAt: null }, username: 'u' };

describe('the my ideas page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    open = true;
    getMyIdeas.mockResolvedValue(data);
  });

  it('sends a visitor to sign in and back to the list', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(MyIdeasPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fideas%2Fmine')
    );
  });

  it('sends an account that may not play to the maintenance page', async () => {
    open = false;
    verifyPlayer.mockResolvedValue({ ...player, invited: false });

    await expect(MyIdeasPage()).rejects.toEqual(redirectTo('/maintenance'));
  });

  it.each([
    ['has no career', null],
    ['was dismissed', { id: 'c', teamId: 't', seasonId: 's', dismissed: true }],
    [
      'has a career being fast-forwarded',
      { id: 'c', teamId: 't', seasonId: 's', fastForwarding: true },
    ],
  ])('shows the list to an account that %s', async (_name, career) => {
    verifyPlayer.mockResolvedValue({ ...player, career });

    expect((await MyIdeasPage()).props).toEqual(data);
  });
});
