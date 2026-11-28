import { beforeEach, describe, expect, it, vi } from 'vitest';

import { finishLiveGame } from './finishLiveGame';

import { finishGame, served } from '@game/__tests__/mocks/gameActions';
import { noteGameFinished } from '@game/lib/analytics/playSession/playSessionStore';

vi.mock('@game/server/actions/games/finishGame', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/lib/analytics/playSession/playSessionStore', () => ({ noteGameFinished: vi.fn() }));

const finalState = { homeScore: 24, awayScore: 17, quarter: 4, isCompleted: true };

describe('finishLiveGame', () => {
  beforeEach(() => {
    finishGame.mockReset();
    vi.mocked(noteGameFinished).mockReset();
  });

  it("keeps the next snap number the server names after the last play, and the game's box score", async () => {
    finishGame.mockResolvedValue(served({ gameState: finalState, nextSnap: 142, boxScore: null }));

    expect(await finishLiveGame('g1')).toEqual({
      kind: 'finished',
      game: finalState,
      nextSnap: 142,
      boxScore: null,
    });
    expect(finishGame).toHaveBeenCalledWith({ gameId: 'g1' });
  });

  it("fails with the server's reason when it refuses", async () => {
    finishGame.mockResolvedValue({ ok: false, error: 'not_allowed', message: 'Not your game' });

    expect(await finishLiveGame('g1')).toEqual({ kind: 'failed', message: 'Not your game' });
  });

  it('counts a game finished in the visit only when the server finished it now', async () => {
    finishGame.mockResolvedValue(
      served({ gameState: finalState, nextSnap: 142, boxScore: null, finishedNow: true })
    );
    await finishLiveGame('g1');
    expect(noteGameFinished).toHaveBeenCalledWith('g1');

    finishGame.mockResolvedValue(
      served({ gameState: finalState, nextSnap: 142, boxScore: null, finishedNow: false })
    );
    await finishLiveGame('g1');
    finishGame.mockResolvedValue({ ok: false, error: 'not_allowed', message: 'Not your game' });
    await finishLiveGame('g1');

    expect(noteGameFinished).toHaveBeenCalledTimes(1);
  });
});
