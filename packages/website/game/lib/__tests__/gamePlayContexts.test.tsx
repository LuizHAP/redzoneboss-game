/**
 * GamePlayProvider context integration tests.
 *
 * Proves the memoization contract that Phase 4 depends on: after an update
 * that touches ONLY live-state fields, the value objects published by the
 * static, ui and actions slices keep their exact object reference, so React
 * does not notify their consumers.
 *
 * Scope note (04-CONTEXT.md D-03): these are reference-equality assertions
 * only. There is deliberately NO render-counting component and no assertion
 * on re-render counts here — observed render behavior is validated manually
 * with the React Profiler, and automated render-count tests were explicitly
 * declined. Object identity is the thing this file is allowed to prove, and
 * it is the input React itself uses to decide whether to re-render.
 *
 * `useGameEngine` is mocked so a test can flip a single live field without
 * running a real simulated game.
 */

import type {
  SimulationGameState,
  PlayerGameStats,
  SimulationEvent,
} from '@endzone/shared/types/simulation';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import { initialState, type GameEngineState } from '@game/lib/gamePlay/engineState';
import { useGameActions } from '@game/lib/gamePlay/gameActionsContext';
import { useGameLiveState } from '@game/lib/gamePlay/gameLiveStateContext';
import { GamePlayProvider } from '@game/lib/gamePlay/gamePlayProvider';
import { useGamePlays } from '@game/lib/gamePlay/gamePlaysContext';
import { useGameStatic } from '@game/lib/gamePlay/gameStaticContext';
import { useGameUiState } from '@game/lib/gamePlay/gameUiStateContext';
import type { GameActionsValue, TeamInfo } from '@game/lib/gamePlay/types';

// The engine is mocked; the provider reads whatever `currentEngine` holds at
// render time, which lets a test simulate "one play happened" by swapping in
// a new state object and re-rendering.
vi.mock('@game/lib/gamePlay/useGameEngine', () => ({
  useGameEngine: () => currentEngine,
}));

const mockHomeTeam: TeamInfo = {
  id: 'team-home',
  name: 'Home Team',
  city: 'Home City',
  abbreviation: 'HOM',
  primaryColor: '#FF0000',
  secondaryColor: '#0000FF',
};

const mockAwayTeam: TeamInfo = {
  id: 'team-away',
  name: 'Away Team',
  city: 'Away City',
  abbreviation: 'AWY',
  primaryColor: '#00FF00',
  secondaryColor: '#FFFF00',
};

/** The 13 engine actions. Identity is what matters, not behavior. */
const mockActions: GameActionsValue = {
  initializeGame: vi.fn(async () => undefined),
  handleCoinTossChoices: vi.fn(),
  startGame: vi.fn(),
  proceedToKickoff: vi.fn(),
  proceedToGamePlay: vi.fn(),
  pauseGame: vi.fn(),
  resumeGame: vi.fn(),
  playNextPlay: vi.fn(),
  setSimulationSpeed: vi.fn(),
  submitDecision: vi.fn(),
  resetGame: vi.fn(),
  simulateInstantly: vi.fn(async () => undefined),
  toggleAiDecisionMaker: vi.fn(),
  holdForReplay: vi.fn(),
  applyAggressiveness: vi.fn(),
  heldSnap: vi.fn(() => null),
};

function makeGameState(homeScore: number): SimulationGameState {
  return {
    gameId: 'game-1',
    homeTeamId: 'team-home',
    awayTeamId: 'team-away',
    phase: 'normal_play',
    clock: { quarter: 1, timeRemaining: 900, playClockRemaining: 40, isRunning: true },
    score: {
      home: homeScore,
      away: 0,
      homeByQuarter: [homeScore, 0, 0, 0, 0],
      awayByQuarter: [0, 0, 0, 0, 0],
    },
    possession: null,
    downAndDistance: null,
    isKickoff: false,
    receivingTeamId: null,
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
  };
}

/** A mid-game engine state with every slice populated. */
function makeEngineState(overrides: Partial<GameEngineState> = {}): GameEngineState {
  return {
    ...initialState,
    gameId: 'game-1',
    homeTeam: mockHomeTeam,
    awayTeam: mockAwayTeam,
    userTeamId: 'team-home',
    currentWeek: 5,
    gameState: makeGameState(0),
    ceremonyPhase: 'none',
    isPlaying: true,
    ...overrides,
  };
}

let currentEngine: { state: GameEngineState; actions: GameActionsValue };

function setEngineState(state: GameEngineState): void {
  currentEngine = { state, actions: mockActions };
}

function Wrapper({ children }: { children: ReactNode }) {
  return <GamePlayProvider>{children}</GamePlayProvider>;
}

beforeEach(() => {
  setEngineState(makeEngineState());
});

describe('GamePlayProvider slice memoization', () => {
  it('keeps the static slice object reference identical across a live-state-only update', () => {
    const { result, rerender } = renderHook(() => useGameStatic(), { wrapper: Wrapper });
    const before = result.current;

    // Simulate one play: only live-state fields change.
    setEngineState(makeEngineState({ gameState: makeGameState(7) }));
    rerender();

    expect(result.current).toBe(before);
  });

  it('keeps the actions reference identical across a live-state-only update', () => {
    const { result, rerender } = renderHook(() => useGameActions(), { wrapper: Wrapper });
    const before = result.current;

    setEngineState(makeEngineState({ gameState: makeGameState(7) }));
    rerender();

    expect(result.current).toBe(before);
    expect(result.current).toBe(mockActions);
  });

  it('keeps the ui slice object reference identical across a live-state-only update', () => {
    const { result, rerender } = renderHook(() => useGameUiState(), { wrapper: Wrapper });
    const before = result.current;

    setEngineState(makeEngineState({ gameState: makeGameState(7) }));
    rerender();

    expect(result.current).toBe(before);
  });

  it('keeps the plays slice object reference identical when only live state changes', () => {
    const { result, rerender } = renderHook(() => useGamePlays(), { wrapper: Wrapper });
    const before = result.current;

    setEngineState(makeEngineState({ gameState: makeGameState(7) }));
    rerender();

    expect(result.current).toBe(before);
  });

  it('publishes a NEW live slice object when live state changes', () => {
    const { result, rerender } = renderHook(() => useGameLiveState(), { wrapper: Wrapper });
    const before = result.current;

    const nextGameState = makeGameState(7);
    setEngineState(makeEngineState({ gameState: nextGameState }));
    rerender();

    expect(result.current).not.toBe(before);
    expect(result.current.gameState).toBe(nextGameState);
  });

  it('publishes a NEW plays slice object when the play log grows', () => {
    const { result, rerender } = renderHook(() => useGamePlays(), { wrapper: Wrapper });
    const before = result.current;

    const nextPlays = [{ id: 'evt-1' } as unknown as SimulationEvent];
    setEngineState(makeEngineState({ plays: nextPlays }));
    rerender();

    expect(result.current).not.toBe(before);
    expect(result.current.plays).toBe(nextPlays);
  });

  it('keeps the static slice stable even when several live fields change at once', () => {
    const { result, rerender } = renderHook(() => useGameStatic(), { wrapper: Wrapper });
    const before = result.current;

    const nextPlayerStats: PlayerGameStats[] = [];
    setEngineState(
      makeEngineState({
        gameState: makeGameState(14),
        playerStats: nextPlayerStats,
        plays: [{ id: 'evt-1' } as unknown as SimulationEvent],
      })
    );
    rerender();

    expect(result.current).toBe(before);
  });

  it('rebuilds the static slice when a static field actually changes', () => {
    const { result, rerender } = renderHook(() => useGameStatic(), { wrapper: Wrapper });
    const before = result.current;

    setEngineState(makeEngineState({ currentWeek: 6 }));
    rerender();

    expect(result.current).not.toBe(before);
    expect(result.current.currentWeek).toBe(6);
  });

  it('exposes each slice with its own fields', () => {
    const { result } = renderHook(
      () => ({
        staticSlice: useGameStatic(),
        live: useGameLiveState(),
        plays: useGamePlays(),
        ui: useGameUiState(),
        actions: useGameActions(),
      }),
      { wrapper: Wrapper }
    );

    expect(result.current.staticSlice.homeTeam).toBe(mockHomeTeam);
    expect(result.current.staticSlice.currentWeek).toBe(5);
    expect(result.current.live.gameState?.score.home).toBe(0);
    expect(result.current.plays.plays).toEqual([]);
    expect(result.current.ui.isPlaying).toBe(true);
    expect(result.current.actions).toBe(mockActions);
  });

  it('omits pendingTacticalDecision from the ui slice when it is not set', () => {
    const { result } = renderHook(() => useGameUiState(), { wrapper: Wrapper });

    expect('pendingTacticalDecision' in result.current).toBe(false);
  });

  it('includes pendingTacticalDecision in the ui slice when set', () => {
    setEngineState(makeEngineState({ pendingTacticalDecision: 'field_goal' }));
    const { result } = renderHook(() => useGameUiState(), { wrapper: Wrapper });

    expect(result.current.pendingTacticalDecision).toBe('field_goal');
  });
});

describe('slice hook guards outside GamePlayProvider', () => {
  const cases: Array<[string, () => unknown]> = [
    ['useGameStatic', useGameStatic],
    ['useGameLiveState', useGameLiveState],
    ['useGamePlays', useGamePlays],
    ['useGameUiState', useGameUiState],
    ['useGameActions', useGameActions],
  ];

  it.each(cases)('%s throws when rendered outside the provider', (name, hook) => {
    // React logs the thrown render error; silence it so the suite output stays
    // readable while still asserting on the throw.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => hook())).toThrow(
      `${name} must be used within a GamePlayProvider`
    );

    consoleError.mockRestore();
  });
});
