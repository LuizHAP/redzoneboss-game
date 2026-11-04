/**
 * Behavioral test for `useGameEngine`'s `initializeGame` wiring: it takes the week's games and the
 * week from what the page read, stores the home/away teams and userTeamId, and enters the
 * coin-toss ceremony phase. This exercises the full hook so a regression in the engine's own
 * wiring would be caught.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

import {
  finishGame,
  freshGame,
  kickoff,
  playSnap,
  served as serve,
  servedPlay,
} from '@game/__tests__/mocks/gameActions';
import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/finishGame', () => import('@game/__tests__/mocks/gameActions'));

const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Buccaneers',
  city: 'Tampa Bay',
  abbreviation: 'TB',
  primaryColor: '#D50A0A',
  secondaryColor: '#34302B',
};

const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  primaryColor: '#A71930',
  secondaryColor: '#000000',
};

describe('useGameEngine — initializeGame', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("takes the week's games from the page and enters the coin-toss ceremony phase", async () => {
    const { result } = renderHook(() => useGameEngine());

    expect(result.current.state.ceremonyPhase).toBe('none');

    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id, {
        ...freshGame,
        currentWeek: 4,
        weekGames: [
          {
            id: 'other-game',
            homeTeamId: 'team-3',
            awayTeamId: 'team-4',
            homeTeamName: 'Green Bay Packers',
            homeTeamAbbr: 'GB',
            homeTeam: teamMarkForTest('GB'),
            awayTeamName: 'Chicago Bears',
            awayTeamAbbr: 'CHI',
            awayTeam: teamMarkForTest('CHI'),
            homeScore: 0,
            awayScore: 0,
            status: 'scheduled',
          },
        ],
      });
    });

    expect(result.current.state.ceremonyPhase).toBe('coin_toss');
    expect(result.current.state.currentWeek).toBe(4);
    expect(result.current.state.homeTeam).toEqual(HOME);
    expect(result.current.state.awayTeam).toEqual(AWAY);
    expect(result.current.state.userTeamId).toBe(HOME.id);
    expect(result.current.state.gameId).toBe('user-game');
    expect(result.current.state.backgroundGames).toHaveLength(1);
    expect(result.current.state.backgroundGames[0]).toMatchObject({
      id: 'other-game',
      homeTeamName: 'Green Bay Packers',
      awayTeamName: 'Chicago Bears',
    });
    expect(result.current.state.isLoading).toBe(false);
    expect(result.current.state.homeTeamStats).toMatchObject({
      teamId: HOME.id,
      gameId: 'user-game',
    });
    expect(result.current.state.awayTeamStats).toMatchObject({
      teamId: AWAY.id,
      gameId: 'user-game',
    });
  });
});

describe('useGameEngine — handleCoinTossChoices', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function tossWonByCaller(userTeamId: string | null) {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, userTeamId, freshGame);
    });

    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });

    return result.current.state.coinTossResult;
  }

  it("gives the toss to the user's team when the user wins the call", async () => {
    expect(await tossWonByCaller(HOME.id)).toMatchObject({
      winningTeamId: HOME.id,
      receivingTeamId: HOME.id,
      kickingTeamId: AWAY.id,
    });
  });

  // Without a user team, the coin toss modal has the away team make the call.
  it('gives the toss to the away team when it wins the call in spectator mode', async () => {
    expect(await tossWonByCaller(null)).toMatchObject({
      winningTeamId: AWAY.id,
      receivingTeamId: AWAY.id,
      kickingTeamId: HOME.id,
    });
  });
});

describe('useGameEngine — proceedToKickoff', () => {
  const served = {
    kickoff: {
      kickDistance: 70,
      returnYards: 0,
      isTouchback: true,
      isReturnTouchdown: false,
      startingYardLine: 30,
      kickingTeam: 'home',
      receivingTeam: 'away',
      description: 'TB kicks it deep for a touchback. ATL start at their 30.',
    },
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: '15:00',
      down: 1,
      distance: 10,
      yardLine: 30,
      possession: 'away',
      isCompleted: false,
    },
  };
  beforeEach(() => {
    kickoff.mockReset().mockResolvedValue(serve(served));
    playSnap.mockReset().mockResolvedValue({ ok: false, error: 'failed' });
    finishGame.mockReset();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The kickoff shown after the coin toss was drawn in the browser, while the server kicked off
  // to the home team whoever won the toss, so the game went on from another spot or with the
  // other team's offense.
  it("shows the server's opening kickoff to the team the coin toss gave the ball", async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id, freshGame);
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
    await waitFor(() => expect(result.current.state.ceremonyPhase).toBe('kickoff_result'));

    expect(kickoff).toHaveBeenCalledWith({ gameId: 'user-game', receivingTeam: 'away', snap: 0 });
    expect(result.current.state.kickoffResult).toMatchObject({
      kickingTeamId: HOME.id,
      receivingTeamId: AWAY.id,
      kickDistance: 70,
      isTouchback: true,
      startingYardLine: 30,
    });
    expect(result.current.state.gameState?.possession?.teamId).toBe(AWAY.id);
    expect(result.current.state.gameState?.downAndDistance?.lineOfScrimmage).toBe(30);
    expect(result.current.state.plays[0]?.description).toBe(served.kickoff.description);
  });

  // "Simulate instantly" played the rest of the game in the browser with made-up plays, whose
  // score was then saved as the game's result.
  it('finishes the game on the server when simulating instantly', async () => {
    finishGame.mockResolvedValue(
      serve({
        gameState: {
          homeScore: 24,
          awayScore: 17,
          quarter: 4,
          isCompleted: true,
          homeByQuarter: [7, 10, 0, 7, 0],
          awayByQuarter: [3, 7, 7, 0, 0],
        },
        nextSnap: 140,
        boxScore: null,
      })
    );
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id, freshGame);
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
    await waitFor(() => expect(result.current.state.ceremonyPhase).toBe('kickoff_result'));
    act(() => result.current.actions.proceedToGamePlay());
    act(() => result.current.actions.pauseGame());
    act(() => result.current.actions.resumeGame());

    await act(async () => {
      await result.current.actions.simulateInstantly();
    });

    expect(finishGame).toHaveBeenCalledWith({ gameId: 'user-game' });
    expect(result.current.state.gameState).toMatchObject({
      phase: 'game_over',
      score: {
        home: 24,
        away: 17,
        homeByQuarter: [7, 10, 0, 7, 0],
        awayByQuarter: [3, 7, 7, 0, 0],
      },
    });
    expect(result.current.state.plays).toHaveLength(1);
  });

  // The away team misses a field goal in the browser, then the server plays the rest of the game
  async function simToEndAfterAnAwayMiss(boxScore: object | null) {
    const awayMissesAFieldGoal = {
      play: {
        quarter: 1,
        time: '12:00',
        down: 4,
        distance: 6,
        yardLine: 68,
        playType: 'field_goal',
        result: 'missed',
        yardsGained: 0,
        points: 0,
        description: 'ATL 49-yard field goal is NO GOOD',
      },
      gameState: {
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        timeRemaining: '11:55',
        down: 1,
        distance: 10,
        yardLine: 39,
        possession: 'home',
        isCompleted: false,
      },
      nextDown: { down: 1, distance: 10, yardLine: 39, possession: 'home' },
      followUps: [],
      week: [],
    };
    playSnap
      .mockResolvedValueOnce(servedPlay(awayMissesAFieldGoal))
      .mockResolvedValue({ ok: false, error: 'failed' });
    finishGame.mockResolvedValue(
      serve({
        gameState: { homeScore: 6, awayScore: 0, quarter: 4, isCompleted: true },
        nextSnap: 120,
        boxScore,
      })
    );
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id, freshGame);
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
    await waitFor(() => expect(result.current.state.ceremonyPhase).toBe('kickoff_result'));
    act(() => result.current.actions.proceedToGamePlay());
    // The opening kickoff replays on the field before the first snap
    await waitFor(() => expect(result.current.state.awayTeamStats?.fieldGoalAttempts).toBe(1), {
      timeout: 3000,
    });

    await act(async () => {
      await result.current.actions.simulateInstantly();
    });
    return result.current.state;
  }

  const box = (made: number, attempted: number, totalYards: number, punts: number) => ({
    totalYards,
    passingYards: totalYards,
    rushingYards: 0,
    turnovers: 0,
    firstDowns: 0,
    fieldGoalsMade: made,
    fieldGoalsAttempted: attempted,
    possessions: 0,
    punts,
  });

  // After "Sim to End" the summary kept the stats of the plays run in the browser: the field goals
  // the server kicked read 0/0, as in a game whose plays had 3/3 and 2/2.
  it('shows the whole game box score once the server has finished it', async () => {
    const state = await simToEndAfterAnAwayMiss({
      home: box(2, 2, 301, 3),
      away: box(0, 1, 244, 5),
    });

    expect(state.homeTeamStats).toMatchObject({
      fieldGoalsMade: 2,
      fieldGoalAttempts: 2,
      totalYards: 301,
      punts: 3,
    });
    expect(state.awayTeamStats).toMatchObject({
      fieldGoalsMade: 0,
      fieldGoalAttempts: 1,
      totalYards: 244,
      punts: 5,
    });
  });

  it("keeps the browser's numbers when the server has no box score", async () => {
    const state = await simToEndAfterAnAwayMiss(null);

    expect(state.gameState?.phase).toBe('game_over');
    expect(state.awayTeamStats).toMatchObject({ fieldGoalsMade: 0, fieldGoalAttempts: 1 });
    expect(state.homeTeamStats).toMatchObject({ fieldGoalsMade: 0, fieldGoalAttempts: 0 });
  });
});
