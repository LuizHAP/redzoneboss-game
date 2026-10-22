import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
};

const openingKickoff = {
  kickoff: {
    kickDistance: 65,
    returnYards: 0,
    isTouchback: true,
    isReturnTouchdown: false,
    startingYardLine: 35,
    kickingTeam: 'home',
    receivingTeam: 'away',
    description: 'GB kicks it deep for a touchback. IND start at their 35.',
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 2,
    timeRemaining: '0:15',
    down: 1,
    distance: 10,
    yardLine: 65,
    possession: 'away',
    isCompleted: false,
  },
  nextSnap: 1,
};

function awayPass(quarter: number, time: string, after: string, yardLine: number) {
  return {
    play: {
      quarter,
      time,
      down: 1,
      distance: 10,
      yardLine,
      playType: 'pass',
      result: 'complete',
      yardsGained: 7,
      description: 'Jones completes short pass to Warren for 7 yards',
      points: 0,
      offense: 'away',
    },
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter,
      timeRemaining: after,
      possession: 'away',
      isCompleted: false,
    },
    nextDown: { down: 2, distance: 3, yardLine: yardLine + 7, possession: 'away' },
  };
}

// The half's last score with seconds left: the server answers the field goal and the second
// half's opening kickoff together, as production did on 2026-10-22.
const fieldGoalBeforeTheHalf = {
  play: {
    quarter: 2,
    time: '0:05',
    down: 2,
    distance: 3,
    yardLine: 72,
    playType: 'field_goal',
    result: 'field_goal',
    yardsGained: 0,
    description: 'Shrader 45-yard field goal is GOOD',
    points: 3,
    offense: 'away',
    scoringTeam: 'away',
    highlight: { kind: 'field_goal', label: '45-YARD FIELD GOAL' },
  },
  followUps: [
    {
      playType: 'kickoff',
      result: 'kickoff',
      description: 'GB kicks it 66 yards, IND return it 35 yards to their 35.',
      team: 'home',
      points: 0,
      highlight: null,
      quarter: 3,
    },
  ],
  gameState: {
    homeScore: 0,
    awayScore: 3,
    quarter: 3,
    timeRemaining: '15:00',
    possession: 'away',
    isCompleted: false,
  },
  nextDown: { down: 1, distance: 10, yardLine: 35, possession: 'away' },
};

function homeScramble() {
  return {
    play: {
      quarter: 2,
      time: '0:33',
      down: 3,
      distance: 23,
      yardLine: 56,
      playType: 'run',
      result: 'rush',
      yardsGained: 10,
      description: 'Love scrambles for 10 yards',
      points: 0,
      offense: 'home',
    },
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 2,
      timeRemaining: '0:28',
      possession: 'home',
      isCompleted: false,
    },
    nextDown: { down: 4, distance: 13, yardLine: 66, possession: 'home' },
  };
}

const homeFieldGoal = {
  play: {
    quarter: 2,
    time: '0:28',
    down: 4,
    distance: 13,
    yardLine: 66,
    playType: 'field_goal',
    result: 'field_goal',
    yardsGained: 0,
    description: 'Smack 51-yard field goal is GOOD',
    points: 3,
    offense: 'home',
    scoringTeam: 'home',
    highlight: { kind: 'field_goal', label: '51-YARD FIELD GOAL' },
  },
  followUps: [
    {
      playType: 'kickoff',
      result: 'touchback',
      description: 'GB kicks it deep for a touchback. IND start at their 35.',
      team: 'home',
      points: 0,
      highlight: null,
    },
  ],
  gameState: {
    homeScore: 3,
    awayScore: 0,
    quarter: 2,
    timeRemaining: '0:23',
    possession: 'away',
    isCompleted: false,
  },
  nextDown: { down: 1, distance: 10, yardLine: 35, possession: 'away' },
};

// Production (2026-10-22): the player's field goal on 4th down, then a field goal at 0:05 answered
// with the second half's kickoff. The game stopped after it, but for a request held 57 s before the
// server ran it, not for the engine: this keeps the engine's part of that path covered.
describe('useGameEngine — through the player’s 4th down and the half', () => {
  let asked: number[];
  let current: number;
  let answers: Map<number, object>;
  const homeKickoff = {
    ...openingKickoff,
    gameState: {
      ...openingKickoff.gameState,
      timeRemaining: '0:40',
      yardLine: 46,
      possession: 'home',
    },
  };
  const script = (snap: number) => {
    if (snap === 1) return homeScramble();
    if (snap === 2) return homeFieldGoal;
    if (snap === 3) return awayPass(2, '0:23', '0:15', 35);
    if (snap === 4) return awayPass(2, '0:15', '0:10', 42);
    if (snap === 5) return fieldGoalBeforeTheHalf;
    return awayPass(3, '14:54', `${14 - snap}:16`, 35);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    asked = [];
    current = 1;
    answers = new Map();
    kickoffAction.mockReset().mockResolvedValue(served(homeKickoff));
    playSnap.mockReset().mockImplementation(async ({ snap }: { snap: number }) => {
      asked.push(snap);
      if (snap === current - 1) return servedPlay({ ...answers.get(snap), nextSnap: current });
      if (snap !== current) return { ok: false, error: 'stale_snap', currentSnap: current };
      answers.set(snap, script(snap));
      current += 1;
      return servedPlay({ ...answers.get(snap), nextSnap: current });
    });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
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

  it('keeps playing into the third quarter, asking for each snap once', async () => {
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

    for (
      let elapsed = 0;
      !result.current.state.isAwaitingDecision && elapsed < 20_000;
      elapsed += 100
    ) {
      await advance(100);
    }
    await advance(5000);
    act(() => result.current.actions.submitDecision('field_goal'));
    for (let elapsed = 0; asked.length < 9 && elapsed < 60_000; elapsed += 100) {
      await advance(100);
    }
    const paused = result.current.state.isPaused;
    act(() => result.current.actions.pauseGame());

    expect(paused).toBe(false);
    expect(asked.slice(0, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
