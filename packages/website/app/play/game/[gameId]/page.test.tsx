import { beforeEach, describe, expect, it, vi } from 'vitest';

import LiveGamePage from './page';

const verifyPlayer = vi.fn();
const getGamePage = vi.fn();
const getDraftBlock = vi.fn();
vi.mock('@game/server/session/verifyPlayer', () => ({ verifyPlayer: () => verifyPlayer() }));
vi.mock('@game/server/data/games/getGamePage', () => ({
  getGamePage: (p: unknown, id: unknown) => getGamePage(p, id),
}));
vi.mock('@game/server/data/draft/getDraftBlock', () => ({
  getDraftBlock: (p: unknown) => getDraftBlock(p),
}));
vi.mock('@game/screens/liveGameScreen/liveGameScreen', () => ({ LiveGameScreen: () => null }));

const redirectTo = (path: string) =>
  expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
const career = { id: 'c', teamId: 't', seasonId: 's' };

describe('the live game page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyPlayer.mockResolvedValue({ authUserId: 'u', invited: true, teamId: 't', career });
    getGamePage.mockResolvedValue({ game: {} });
  });

  it('sends the coach to the draft while it is open', async () => {
    getDraftBlock.mockResolvedValue({ state: 'waiting' });

    await expect(LiveGamePage({ params: Promise.resolve({ gameId: 'g' }) })).rejects.toEqual(
      redirectTo('/play/draft')
    );
  });

  it('opens the game once the draft is complete or there is none', async () => {
    getDraftBlock.mockResolvedValue({ state: 'complete' });
    await expect(LiveGamePage({ params: Promise.resolve({ gameId: 'g' }) })).resolves.toBeTruthy();

    getDraftBlock.mockResolvedValue(null);
    await expect(LiveGamePage({ params: Promise.resolve({ gameId: 'g' }) })).resolves.toBeTruthy();
  });
});
