import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { useLiveGameBroadcast } from './useLiveGameBroadcast';

import { freshGame } from '@game/__tests__/mocks/gameActions';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import type { TeamInfo, GameInitialization } from '@game/lib/gamePlay/types';

/**
 * Characterization tests for the live-game container hook.
 *
 * Added alongside two fire-and-forget fixes here:
 *   - `initializeGame` is now wrapped, because useGameLifecycle types the prop as
 *     void-returning while game.initializeGame is async;
 *   - `goToDashboard` voids the navigate() promise.
 * Both must keep calling the same underlying functions with the same arguments, so
 * every assertion below holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const lifecycleSpy = vi.fn();
vi.mock('./useGameLifecycle', () => ({
  useGameLifecycle: (params: unknown) => lifecycleSpy(params),
}));

vi.mock('./usePostGameAdvance', () => ({
  usePostGameAdvance: (params: typeof postGameParams) => {
    postGameParams = params;
    return {
      isAdvancing: false,
      advanceMessage: '',
      handleViewStatusComplete: vi.fn(),
    };
  },
}));

vi.mock('@game/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts', () => ({
  useGameKeyboardShortcuts: vi.fn(),
}));

vi.mock('@game/hooks/useFieldReplay/useFieldReplay', () => ({
  useFieldReplay: () => ({ sequence: null, caption: null, summaryReady: false }),
}));

vi.mock('./useGameSlices', () => ({
  useGameSlices: () => slices,
}));

let postGameParams: { goToDashboard: () => void; goToRecap: (week: number) => void };
let slices: ReturnType<typeof buildSlices>;

const homeTeam: TeamInfo = {
  id: 'team-home',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const awayTeam: TeamInfo = {
  id: 'team-away',
  name: 'Bears',
  city: 'Chicago',
  abbreviation: 'CHI',
  primaryColor: '#0B162A',
  secondaryColor: '#C83803',
};

const onTheClock = { score: { home: 0, away: 0 }, clock: { quarter: 1 } };

function buildSlices(overrides: Record<string, unknown> = {}) {
  return {
    gameState: null,
    isPlaying: false,
    isPaused: false,
    isLoading: false,
    isAwaitingDecision: false,
    ceremonyPhase: 'none',
    pauseGame: vi.fn(),
    resumeGame: vi.fn(),
    submitDecision: vi.fn(),
    initializeGame: vi.fn(() => Promise.resolve()),
    homeTeamStats: {},
    awayTeamStats: {},
    plays: [],
    tacticalPrompt: null,
    aiDecisionMaker: null,
    startGame: vi.fn(),
    playNextPlay: vi.fn(),
    ...overrides,
  };
}

function render(overrides: Record<string, unknown> = {}, props: Record<string, unknown> = {}) {
  slices = buildSlices(overrides);
  return renderHook(() =>
    useLiveGameBroadcast({
      gameId: 'game-1',
      homeTeam,
      awayTeam,
      userTeamId: 'team-home',
      initialization: freshGame,
      ...props,
    } as Parameters<typeof useLiveGameBroadcast>[0])
  );
}

beforeEach(() => {
  resetNavigation();
  lifecycleSpy.mockClear();
});

describe('initializeGame handoff', () => {
  it('forwards all five arguments through to game.initializeGame', () => {
    render();

    const passed = lifecycleSpy.mock.calls[0]?.[0] as {
      initializeGame: (
        a: string,
        b: TeamInfo,
        c: TeamInfo,
        d: string | null,
        e: GameInitialization
      ) => void;
    };
    passed.initializeGame('game-9', homeTeam, awayTeam, 'team-away', freshGame);

    expect(slices.initializeGame).toHaveBeenCalledWith(
      'game-9',
      homeTeam,
      awayTeam,
      'team-away',
      freshGame
    );
  });

  // Regression guard, not characterization: before the wrapper this returned the raw
  // promise, which is what no-misused-promises flagged.
  it('returns undefined rather than the promise, matching the void-typed prop', () => {
    render();

    const passed = lifecycleSpy.mock.calls[0]?.[0] as {
      initializeGame: (
        a: string,
        b: TeamInfo,
        c: TeamInfo,
        d: string | null,
        e: GameInitialization
      ) => unknown;
    };

    expect(passed.initializeGame('game-9', homeTeam, awayTeam, null, freshGame)).toBeUndefined();
  });

  it('does not throw when the underlying initializeGame rejects', () => {
    render({ initializeGame: vi.fn(() => Promise.reject(new Error('boom'))) });

    const passed = lifecycleSpy.mock.calls[0]?.[0] as {
      initializeGame: (
        a: string,
        b: TeamInfo,
        c: TeamInfo,
        d: string | null,
        e: GameInitialization
      ) => void;
    };

    expect(() =>
      passed.initializeGame('game-9', homeTeam, awayTeam, null, freshGame)
    ).not.toThrow();
  });

  it('passes the screen props straight through to the lifecycle hook', () => {
    render();

    expect(lifecycleSpy.mock.calls[0]?.[0]).toMatchObject({
      gameId: 'game-1',
      homeTeam,
      awayTeam,
      userTeamId: 'team-home',
      isLoading: false,
      isPlaying: false,
      ceremonyPhase: 'none',
    });
  });
});

describe('goToDashboard', () => {
  it('navigates to /play/dashboard', () => {
    const { result } = render();

    result.current.goToDashboard();

    expect(router.push).toHaveBeenCalledWith('/play/dashboard');
  });

  it('is the same callback handed to usePostGameAdvance', () => {
    const { result } = render();

    postGameParams.goToDashboard();

    expect(router.push).toHaveBeenCalledWith('/play/dashboard');
    expect(postGameParams.goToDashboard).toBe(result.current.goToDashboard);
  });

  it("hands usePostGameAdvance the way to the week's recap, marked as coming from the game", () => {
    render();

    postGameParams.goToRecap(7);

    expect(router.push).toHaveBeenCalledWith('/play/dashboard?recap=7&from=game');
  });
});

describe('currentTeam selection', () => {
  it('follows possession when no decision is pending', () => {
    const away = render({
      gameState: { ...onTheClock, possession: { isHome: false } },
    });
    expect(away.result.current.currentTeam).toBe(awayTeam);
    expect(away.result.current.isHomePossession).toBe(false);

    const home = render({
      gameState: { ...onTheClock, possession: { isHome: true } },
    });
    expect(home.result.current.currentTeam).toBe(homeTeam);
    expect(home.result.current.isHomePossession).toBe(true);
  });

  it('defaults to home possession when the game state has none', () => {
    const { result } = render({ gameState: null });

    expect(result.current.isHomePossession).toBe(true);
    expect(result.current.currentTeam).toBe(homeTeam);
  });

  it("shows the user's own team while a decision is awaited, ignoring possession", () => {
    const { result } = render(
      { isAwaitingDecision: true, gameState: { ...onTheClock, possession: { isHome: true } } },
      { userTeamId: 'team-away' }
    );

    // Only the user decides, so the away user team wins over home possession.
    expect(result.current.currentTeam).toBe(awayTeam);
  });
});
