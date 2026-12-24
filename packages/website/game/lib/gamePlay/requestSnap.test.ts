import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { requestSnap } from './requestSnap';
import { watchGame } from './watchedGames';

import { playSnap, servedPlay } from '@game/__tests__/mocks/gameActions';
import {
  noteGameFinished,
  notePlayActivity,
} from '@game/lib/analytics/playSession/playSessionStore';
import { askDemoSnap } from '@game/lib/demoGame/askDemoSnap';
import { watchSnap } from '@game/server/actions/watch/watchSnap';

vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/watch/watchSnap', () => ({ watchSnap: vi.fn() }));
vi.mock('@game/lib/demoGame/askDemoSnap', () => ({ askDemoSnap: vi.fn() }));
vi.mock('@game/lib/demoGame/demoGames', () => ({
  isDemoGame: (gameId: string) => gameId.startsWith('demo-'),
}));
vi.mock('@game/lib/analytics/playSession/playSessionStore', () => ({
  notePlayActivity: vi.fn(),
  noteGameFinished: vi.fn(),
}));

const request = (gameId: string) =>
  requestSnap({ gameId, playType: 'auto', tacticalDecision: undefined, snap: 3 });

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
}

beforeEach(() => {
  playSnap.mockReset();
  vi.mocked(watchSnap).mockReset();
  vi.mocked(askDemoSnap).mockReset();
  vi.mocked(notePlayActivity).mockReset();
  vi.mocked(noteGameFinished).mockReset();
  setVisibility('visible');
});

afterEach(() => setVisibility('visible'));

describe("a snap's answer, for the visit's counts", () => {
  it("counts the player's own game finished by the snap", async () => {
    playSnap.mockResolvedValue(servedPlay({ gameState: { isCompleted: true }, replayed: false }));

    await request('g1');

    expect(noteGameFinished).toHaveBeenCalledWith('g1');
  });

  it('counts a finish answered again, as its first answer may never have arrived', async () => {
    playSnap.mockResolvedValue(servedPlay({ gameState: { isCompleted: true }, replayed: true }));

    await request('g1');

    expect(noteGameFinished).toHaveBeenCalledWith('g1');
  });

  it('does not count a watched game reaching its end', async () => {
    const unwatch = watchGame('w1');
    vi.mocked(watchSnap).mockResolvedValue(
      servedPlay({ gameState: { isCompleted: true }, replayed: false }) as never
    );

    await request('w1');
    unwatch();

    expect(noteGameFinished).not.toHaveBeenCalled();
  });

  it('notes activity for an answer in a visible tab, not in a hidden one', async () => {
    playSnap.mockResolvedValue(servedPlay({ gameState: { isCompleted: false }, replayed: false }));

    await request('g1');
    expect(notePlayActivity).toHaveBeenCalledTimes(1);

    setVisibility('hidden');
    await request('g1');
    expect(notePlayActivity).toHaveBeenCalledTimes(1);
  });
});

describe('a demo game', () => {
  it('asks the demo step and not the live action, and leaves the visit counts alone', async () => {
    vi.mocked(askDemoSnap).mockResolvedValue(
      servedPlay({ gameState: { isCompleted: true }, replayed: false }) as never
    );

    await requestSnap({ gameId: 'demo-1', playType: 'punt', tacticalDecision: 'punt', snap: 3 });

    expect(askDemoSnap).toHaveBeenCalledWith({
      gameId: 'demo-1',
      playType: 'punt',
      tacticalDecision: 'punt',
      snap: 3,
    });
    expect(playSnap).not.toHaveBeenCalled();
    expect(notePlayActivity).not.toHaveBeenCalled();
    expect(noteGameFinished).not.toHaveBeenCalled();
  });

  it('leaves another game on the live action', async () => {
    playSnap.mockResolvedValue(servedPlay({ gameState: { isCompleted: false }, replayed: false }));

    await request('g1');

    expect(playSnap).toHaveBeenCalledTimes(1);
    expect(askDemoSnap).not.toHaveBeenCalled();
  });
});
