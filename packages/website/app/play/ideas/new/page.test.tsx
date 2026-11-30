import { beforeEach, describe, expect, it, vi } from 'vitest';

import NewIdeaPage from './page';

const verifyPlayer = vi.fn();
const getNewIdeaPage = vi.fn();
let open = true;
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => open }));
vi.mock('@game/server/data/ideas/getNewIdeaPage', () => ({
  getNewIdeaPage: (player: unknown) => getNewIdeaPage(player),
}));
vi.mock('@game/screens/newIdeaScreen/newIdeaScreen', () => ({ NewIdeaScreen: () => null }));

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
const data = {
  quota: { used: 0, limit: 3, nextSlotAt: null },
  username: 'u',
  usernameChosen: true,
};

describe('the new idea page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    open = true;
    getNewIdeaPage.mockResolvedValue(data);
  });

  it('sends a visitor to sign in and back to the form', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(NewIdeaPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fideas%2Fnew')
    );
  });

  it('sends an account that may not play to the maintenance page', async () => {
    open = false;
    verifyPlayer.mockResolvedValue({ ...player, invited: false });

    await expect(NewIdeaPage()).rejects.toEqual(redirectTo('/maintenance'));
  });

  it.each([
    ['has no career', null],
    [
      'has a career being fast-forwarded',
      { id: 'c', teamId: 't', seasonId: 's', fastForwarding: true },
    ],
  ])('shows the form to an account that %s', async (_name, career) => {
    verifyPlayer.mockResolvedValue({ ...player, career });

    const page = await NewIdeaPage();

    expect(page.props).toEqual(data);
  });
});
