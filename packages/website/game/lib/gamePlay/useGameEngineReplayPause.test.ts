import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS } from './replayLength';
import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

import {
  freshGame,
  kickoff as kickoffAction,
  playSnap,
  served,
  servedPlay,
} from '@game/__tests__/mocks/gameActions';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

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
    kickoffAction.mockReset().mockResolvedValue(served(kickoff));
    playSnap.mockReset().mockImplementation(async () => {
      snapTimes.push(Date.now());
      return servedPlay(
        snapTimes.length === 1
          ? playResponse(25, { kind: 'big_play', label: '+25 YARDS' })
          : playResponse(4)
      );
    });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  it('shows the next play right after the highlight replay, having asked for it during it', async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id, freshGame);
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

    // When each play shows: the next snap is asked for during the replay, but shown after it.
    const shownAt: number[] = [];
    const playsBefore = result.current.state.plays.length;
    for (let elapsed = 0; shownAt.length < 3 && elapsed < 10_000; elapsed += 100) {
      await advance(100);
      while (playsBefore + shownAt.length < result.current.state.plays.length) {
        shownAt.push(Date.now());
      }
    }
    act(() => result.current.actions.pauseGame());

    const [bigPlay, routinePlay, nextPlay] = shownAt as [number, number, number];
    expect(routinePlay - bigPlay).toBeGreaterThanOrEqual(HIGHLIGHT_REPLAY_MS);
    expect(nextPlay - routinePlay).toBeLessThan(HIGHLIGHT_REPLAY_MS);
    expect(snapTimes[1]! - snapTimes[0]!).toBeLessThan(HIGHLIGHT_REPLAY_MS);
  });

  it('holds the next snap while the coach replays the last play', async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id, freshGame);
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
    const playsBefore = result.current.state.plays.length;
    for (
      let elapsed = 0;
      result.current.state.plays.length === playsBefore && elapsed < 5_000;
      elapsed += 100
    ) {
      await advance(100);
    }
    const replayAsked = Date.now();
    const shownBefore = result.current.state.plays.length;
    act(() => result.current.actions.holdForReplay(9_000));
    let nextShown = 0;
    for (let elapsed = 0; nextShown === 0 && elapsed < 20_000; elapsed += 100) {
      await advance(100);
      if (result.current.state.plays.length > shownBefore) nextShown = Date.now();
    }
    act(() => result.current.actions.pauseGame());

    expect(nextShown - replayAsked).toBeGreaterThanOrEqual(9_000);
  });

  it("waits for the opening kickoff's replay before the first snap", async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id, freshGame);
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
