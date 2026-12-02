import { beforeEach, describe, expect, it, vi } from 'vitest';

import NewLeaguePage from './page';

const verifyPlayer = vi.fn();
const getHub = vi.fn();
const getLeagueCreatePage = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/hub/getHub', () => ({ getHub: (p: unknown) => getHub(p) }));
vi.mock('@game/server/data/leagues/getLeagueCreatePage', () => ({
  getLeagueCreatePage: (p: unknown) => getLeagueCreatePage(p),
}));
vi.mock('@game/lib/career/careerHub', () => ({ CareerHub: () => null }));
vi.mock('@game/screens/createLeagueScreen/createLeagueScreen', () => ({
  CreateLeagueScreen: () => null,
}));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const player = { authUserId: 'u', userId: 'u', teamId: null, career: null, invited: true };

describe('the create league page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a visitor without a session to sign in, back to this page after', async () => {
    verifyPlayer.mockResolvedValue(null);

    await expect(NewLeaguePage()).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups%2Fleague%2Fnew')
    );
  });

  it('shows the screen with what the reader answers', async () => {
    verifyPlayer.mockResolvedValue(player);
    getLeagueCreatePage.mockResolvedValue({ clubs: [], defaultTime: '21:00', username: 'ana' });

    const page = await NewLeaguePage();

    expect(JSON.stringify(page)).toContain('"defaultTime":"21:00"');
  });
});
