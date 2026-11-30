import { beforeEach, describe, expect, it, vi } from 'vitest';

import IdeasPage from './page';

const verifyPlayer = vi.fn();
const getIdeasBoard = vi.fn();
let open = true;
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => open }));
vi.mock('@game/server/data/ideas/getIdeasBoard', () => ({
  getIdeasBoard: (player: unknown) => getIdeasBoard(player),
}));
vi.mock('@game/screens/ideasScreen/ideasScreen', () => ({ IdeasScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const player = {
  authUserId: 'u',
  userId: 'u',
  teamId: null,
  career: null,
  invited: true,
  admin: false,
  usernameChosen: true,
};
const board = { ideas: [], votedCount: 0 };

describe('the ideas board page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    open = true;
    getIdeasBoard.mockResolvedValue(board);
  });

  it('sends a visitor to sign in and back to the board', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(IdeasPage()).rejects.toEqual(redirectTo('/play/login?returnUrl=%2Fplay%2Fideas'));
    expect(getIdeasBoard).not.toHaveBeenCalled();
  });

  it('sends an account neither invited nor admin to the maintenance page while the game is closed', async () => {
    open = false;
    verifyPlayer.mockResolvedValue({ ...player, invited: false });

    await expect(IdeasPage()).rejects.toEqual(redirectTo('/maintenance'));
  });

  it.each([
    ['has no career', null],
    ['was dismissed', { id: 'c', teamId: 't', seasonId: 's', dismissed: true }],
    [
      'has a career being fast-forwarded',
      { id: 'c', teamId: 't', seasonId: 's', fastForwarding: true },
    ],
  ])('shows the board to an account that %s, with no career bar', async (_name, career) => {
    verifyPlayer.mockResolvedValue({ ...player, career });

    const page = await IdeasPage();

    expect(page.type).toBe((await import('@game/screens/ideasScreen/ideasScreen')).IdeasScreen);
    expect(page.props).toEqual(board);
  });
});
