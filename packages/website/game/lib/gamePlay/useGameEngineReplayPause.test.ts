import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS } from './replayLength';
import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Lions',
  city: 'Detroit',
  abbreviation: 'DET',
  primaryColor: '#0076B6',
  secondaryColor: '#B0B7BC',
};

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response;

const kickoff = {
  kickoff: {
    kickDistance: 65,
    returnYards: 0,
    isTouchback: true,
    isReturnTouchdown: false,
    startingYardLine: 30,
    kickingTeam: 'away',
    receivingTeam: 'home',
    description: 'DET kicks it deep for a touchback. GB start at their 30.',
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '15:00',
    down: 1,
    distance: 10,
    yardLine: 30,
    possession: 'home',
    isCompleted: false,
  },
};

function playResponse(yardsGained: number, highlight?: { kind: string; label: string }) {
  return {
    play: {
      quarter: 1,
      time: '14:30',
      down: 1,
      distance: 10,
      yardLine: 30,
      playType: 'pass',
      result: 'complete',
      yardsGained,
      description: `Pass complete for ${yardsGained} yards`,
      points: 0,
      offense: 'home',
      ...(highlight ? { highlight } : {}),
    },
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: '14:00',
      down: 1,
      distance: 10,
      yardLine: 40,
      possession: 'home',
      isCompleted: false,
    },
    nextDown: { down: 1, distance: 10, yardLine: 40, possession: 'home' },
    followUps: [],
    week: [],
  };
}

// The field replays a play's highlights before the next snap. The pause used to come one snap
// late: the snap after a big play went out at once, cutting the replay, and the snap after the
// next routine play waited the replay's time with the clock standing still.
describe('useGameEngine — the replay pause after a highlight', () => {
  let snapTimes: number[];

  beforeEach(() => {
    vi.useFakeTimers();
    snapTimes = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.endsWith('/kickoff')) {
          return Promise.resolve(jsonResponse({ success: true, data: kickoff }));
        }
        if (url.endsWith('/play')) {
          snapTimes.push(Date.now());
          const body =
            snapTimes.length === 1
              ? playResponse(25, { kind: 'big_play', label: '+25 YARDS' })
              : playResponse(4);
          return Promise.resolve(jsonResponse({ success: true, data: body }));
        }
        return Promise.resolve(jsonResponse({ success: true }));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  it('waits right after the play that made the highlight, and not after the next one', async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });
    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });
    act(() => result.current.actions.proceedToKickoff());
    await advance(100);
    act(() => result.current.actions.proceedToGamePlay());

    for (let elapsed = 0; snapTimes.length < 3 && elapsed < 10_000; elapsed += 100) {
      await advance(100);
    }
    act(() => result.current.actions.pauseGame());

    const [bigPlay, routinePlay, nextSnap] = snapTimes as [number, number, number];
    expect(routinePlay - bigPlay).toBeGreaterThanOrEqual(HIGHLIGHT_REPLAY_MS);
    expect(nextSnap - routinePlay).toBeLessThan(HIGHLIGHT_REPLAY_MS);
  });

  it("waits for the opening kickoff's replay before the first snap", async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });
    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });
    act(() => result.current.actions.proceedToKickoff());
    await advance(100);
    const started = Date.now();
    act(() => result.current.actions.proceedToGamePlay());

    for (let elapsed = 0; snapTimes.length < 1 && elapsed < 10_000; elapsed += 100) {
      await advance(100);
    }
    act(() => result.current.actions.pauseGame());

    expect(snapTimes[0]! - started).toBeGreaterThanOrEqual(ROUTINE_REPLAY_MS);
  });
});
