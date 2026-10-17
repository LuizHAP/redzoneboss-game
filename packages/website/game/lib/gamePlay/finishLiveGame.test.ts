import { afterEach, describe, expect, it, vi } from 'vitest';

import { finishLiveGame } from './finishLiveGame';

const finalState = { homeScore: 24, awayScore: 17, quarter: 4, isCompleted: true };

const answer = (data: object) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data }) })
  );

describe('finishLiveGame', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the next snap number the server names after the last play', async () => {
    answer({ gameState: finalState, nextSnap: 142 });

    expect(await finishLiveGame('g1')).toEqual({
      kind: 'finished',
      game: finalState,
      nextSnap: 142,
    });
  });

  it('has no next snap when the server names none', async () => {
    answer({ gameState: finalState });

    expect(await finishLiveGame('g1')).toMatchObject({ kind: 'finished', nextSnap: null });
  });
});
