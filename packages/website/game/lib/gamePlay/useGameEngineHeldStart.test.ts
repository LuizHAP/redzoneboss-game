import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderLiveGame } from '@game/__tests__/mocks/liveGameHarness/liveGameHarness';
import { snapCheckingServer } from '@game/__tests__/mocks/snapCheckingServer/snapCheckingServer';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

describe.each([
  { wrapper: 'plain', strict: false },
  { wrapper: 'StrictMode', strict: true },
])('useGameEngine — a start held after the kickoff ($wrapper)', ({ strict }) => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.mocked(trackEvent).mockClear();
  });

  it('starts the game paused, asks for no snap, and runs it on resume', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.initialize();
    game.tossCoin();
    await game.kickOff();

    game.run((actions) => actions.proceedToGamePlay({ held: true }));
    await game.advance(10_000);

    expect(server.requests.map(({ action }) => action)).toEqual(['kickoff']);
    expect(game.state()).toMatchObject({ ceremonyPhase: 'none', isPlaying: true, isPaused: true });
    expect(game.state().gameState?.phase).toBe('normal_play');
    expect(trackEvent).not.toHaveBeenCalledWith('live_paused');

    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownPlays().length >= 1, 15_000);

    expect(server.playSnaps()[0]).toBe(1);
    expect(server.playSnaps().filter((snap) => snap === 1)).toHaveLength(1);
    expect(server.refusals).toEqual([]);
  });
});
