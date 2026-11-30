import { beforeEach, describe, expect, it, vi } from 'vitest';

import JoinGroupPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getJoinPage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/groups/getJoinPage', () => ({
  getJoinPage: (p: unknown, code: unknown) => getJoinPage(p, code),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/joinGroupScreen/joinGroupScreen', () => ({ JoinGroupScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const player = {
  authUserId: 'u',
  userId: 'u',
  teamId: null,
  career: null,
  invited: true,
  username: 'lpansarini',
  usernameChosen: true,
};
const params = (code?: string) => ({
  searchParams: Promise.resolve(code === undefined ? {} : { code }),
});

describe('the join group page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getJoinPage.mockResolvedValue({ code: '', lockedMinutes: null });
  });

  it('sends a visitor without a session to sign in, back to the join address with the code', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(JoinGroupPage(params('k7m4qx9p'))).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P')
    );
  });

  it('sends a visitor with a malformed code back to the join address without it', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(JoinGroupPage(params('<script>'))).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups%2Fjoin')
    );
  });

  it('sends an account without a username to choose it, coming back to the code', async () => {
    verifyPlayer.mockResolvedValue({ ...player, usernameChosen: false });

    await expect(JoinGroupPage(params('K7M4QX9P'))).rejects.toEqual(
      redirectTo('/play/username?returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P')
    );
  });

  it('gives the screen the code, the lock and whether the code came from an address', async () => {
    verifyPlayer.mockResolvedValue(player);
    getJoinPage.mockResolvedValue({ code: 'K7M4QX9P', lockedMinutes: 12 });

    const page = await JoinGroupPage(params('k7m4qx9p'));

    expect(getJoinPage).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u' }), 'k7m4qx9p');
    const text = JSON.stringify(page);
    expect(text).toContain('"initialCode":"K7M4QX9P"');
    expect(text).toContain('"lockedMinutes":12');
    expect(text).toContain('"fromLink":true');
  });

  it('is not from a link without a code in the address', async () => {
    verifyPlayer.mockResolvedValue(player);

    const page = await JoinGroupPage(params());

    expect(JSON.stringify(page)).toContain('"fromLink":false');
    expect(getJoinPage).toHaveBeenCalledWith(expect.anything(), '');
  });
});
