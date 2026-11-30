import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCoinTossCeremony } from './useCoinTossCeremony';

import {
  freshGame,
  kickoff,
  playSnap,
  served,
  servedPlay,
} from '@game/__tests__/mocks/gameActions';
import { COIN_FLIP_MS, COIN_RESULT_MS, COIN_STILL_MS } from '@game/lib/gamePlay/coinToss';
import type { GameInitialization, TeamInfo } from '@game/lib/gamePlay/types';
import { useGameEngine } from '@game/lib/gamePlay/useGameEngine';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

let reducedMotion = false;
vi.mock('@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion', () => ({
  usePrefersReducedMotion: () => reducedMotion,
}));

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

const kickoffTo = (receivingTeam: 'home' | 'away') =>
  served({
    kickoff: {
      kickDistance: 65,
      returnYards: 0,
      isTouchback: true,
      isReturnTouchdown: false,
      startingYardLine: 35,
      kickingTeam: receivingTeam === 'home' ? 'away' : 'home',
      receivingTeam,
      description: 'Touchback.',
    },
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: '15:00',
      down: 1,
      distance: 10,
      yardLine: 35,
      possession: receivingTeam,
      isCompleted: false,
    },
    nextSnap: 1,
  });

async function openGame(userTeamId: string | null, initialization: GameInitialization = freshGame) {
  const hook = renderHook(() => {
    const engine = useGameEngine();
    useCoinTossCeremony({
      ceremonyPhase: engine.state.ceremonyPhase,
      coinTossResult: engine.state.coinTossResult,
      homeTeamId: HOME.id,
      userTeamId,
      handleCoinTossChoices: engine.actions.handleCoinTossChoices,
      proceedToKickoff: engine.actions.proceedToKickoff,
      proceedToGamePlay: engine.actions.proceedToGamePlay,
      holdFirstSnap: false,
    });
    return engine;
  });
  await act(async () => {
    await hook.result.current.actions.initializeGame(
      'user-game',
      HOME,
      AWAY,
      userTeamId,
      initialization
    );
  });
  return hook;
}

const reopened: GameInitialization = {
  ...freshGame,
  liveGame: {
    gameState: {
      homeScore: 7,
      awayScore: 0,
      quarter: 2,
      timeRemaining: '6:12',
      down: 1,
      distance: 10,
      yardLine: 40,
      possession: 'home',
      isCompleted: false,
      homeTimeouts: 3,
      awayTimeouts: 3,
      homeByQuarter: [7, 0, 0, 0, 0],
      awayByQuarter: [0, 0, 0, 0, 0],
    },
    nextDown: { down: 1, distance: 10, yardLine: 40, possession: 'home', fieldPosition: 'Own 40' },
    plays: [],
    week: [],
    nextSnap: 12,
  } as unknown as GameInitialization['liveGame'],
};

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

describe('useCoinTossCeremony — the toss nobody calls', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reducedMotion = false;
    kickoff
      .mockReset()
      .mockImplementation(async ({ receivingTeam }: { receivingTeam: 'home' | 'away' }) =>
        kickoffTo(receivingTeam)
      );
    playSnap.mockReset().mockResolvedValue(servedPlay({ play: null }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('gives the kickoff to the team that lost the toss, the winner deferring', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const { result } = await openGame(AWAY.id);
    await advance(0);

    expect(result.current.state.coinTossResult).toMatchObject({
      winningTeamId: HOME.id,
      decision: 'defer',
      receivingTeamId: AWAY.id,
      kickingTeamId: HOME.id,
    });
  });

  it('asks for the kickoff once the coin has landed and its result been read, then plays on with no click', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.8);
    const { result } = await openGame(HOME.id);
    await advance(COIN_FLIP_MS + COIN_RESULT_MS - 100);
    expect(kickoff).not.toHaveBeenCalled();

    await advance(100);
    expect(kickoff).toHaveBeenCalledWith(expect.objectContaining({ receivingTeam: 'home' }));

    await advance(10_000);
    expect(result.current.state.ceremonyPhase).toBe('none');
    expect(result.current.state.isPlaying).toBe(true);
    expect(playSnap).toHaveBeenCalled();
  });

  it('asks for the kickoff sooner when the coin does not fly', async () => {
    reducedMotion = true;
    await openGame(HOME.id);
    await advance(COIN_STILL_MS - 100);
    expect(kickoff).not.toHaveBeenCalled();

    await advance(100);
    expect(kickoff).toHaveBeenCalledOnce();
  });

  it('shows no toss in a game reopened after its kickoff', async () => {
    const { result } = await openGame(HOME.id, reopened);
    await advance(10_000);

    expect(result.current.state.coinTossResult).toBeNull();
    expect(kickoff).not.toHaveBeenCalled();
  });
});

describe('useCoinTossCeremony — the start after the kickoff', () => {
  it.each([
    { holdFirstSnap: true, args: [{ held: true }] },
    { holdFirstSnap: false, args: [undefined] },
  ])('starts the plays once, held: $holdFirstSnap', ({ holdFirstSnap, args }) => {
    const proceedToGamePlay = vi.fn();

    renderHook(() =>
      useCoinTossCeremony({
        ceremonyPhase: 'kickoff_result',
        coinTossResult: null,
        homeTeamId: HOME.id,
        userTeamId: HOME.id,
        handleCoinTossChoices: vi.fn(),
        proceedToKickoff: vi.fn(),
        proceedToGamePlay,
        holdFirstSnap,
      })
    );

    expect(proceedToGamePlay).toHaveBeenCalledOnce();
    expect(proceedToGamePlay).toHaveBeenCalledWith(...args);
  });
});
