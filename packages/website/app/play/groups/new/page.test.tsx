import { beforeEach, describe, expect, it, vi } from 'vitest';

import NewGroupPage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/createGroupScreen/createGroupScreen', () => ({
  CreateGroupScreen: () => null,
}));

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

describe('the create group page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in, back to this page after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(NewGroupPage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups%2Fnew')
    );
  });

  it('sends an account that has not chosen its username to choose it, back to this page after', async () => {
    verifyPlayer.mockResolvedValue({ ...player, usernameChosen: false });

    await expect(NewGroupPage()).rejects.toEqual(
      redirectTo('/play/username?returnUrl=%2Fplay%2Fgroups%2Fnew')
    );
  });

  it('shows the form with the username that will be shown to the members', async () => {
    verifyPlayer.mockResolvedValue(player);

    const page = await NewGroupPage();

    expect(JSON.stringify(page)).toContain('"username":"lpansarini"');
  });
});
