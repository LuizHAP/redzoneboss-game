import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readLiveGame } from './readLiveGame';

import { readLiveState, served } from '@game/__tests__/mocks/gameActions';
import { readDemoGame } from '@game/lib/demoGame/readDemoGame';

vi.mock(
  '@game/server/actions/games/readLiveState',
  () => import('@game/__tests__/mocks/gameActions')
);
vi.mock('@game/server/actions/watch/readWatchState', () => ({ readWatchState: vi.fn() }));
vi.mock('@game/lib/demoGame/readDemoGame', () => ({ readDemoGame: vi.fn() }));
vi.mock('@game/lib/demoGame/demoGames', () => ({
  isDemoGame: (gameId: string) => gameId.startsWith('demo-'),
}));

describe('readLiveGame', () => {
  beforeEach(() => {
    readLiveState.mockReset();
    vi.mocked(readDemoGame).mockReset();
  });

  it('reads a demo game from the browser, calling no live action', async () => {
    const saved = { nextSnap: 7, plays: [], week: [] };
    vi.mocked(readDemoGame).mockReturnValue(saved as never);

    expect(await readLiveGame('demo-1')).toBe(saved);
    expect(readDemoGame).toHaveBeenCalledWith('demo-1');
    expect(readLiveState).not.toHaveBeenCalled();
  });

  it('reads another game through the live action, as it always did', async () => {
    const saved = { nextSnap: 3, plays: [], week: [] };
    readLiveState.mockResolvedValue(served(saved));

    expect(await readLiveGame('g1')).toEqual(saved);
    expect(readLiveState).toHaveBeenCalledWith({ gameId: 'g1' });
    expect(readDemoGame).not.toHaveBeenCalled();
  });
});
