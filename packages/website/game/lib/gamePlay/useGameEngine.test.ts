/**
 * Behavioral test for `useGameEngine`'s `initializeGame` wiring.
 *
 * REQ-009 (04-04 Task 2): initializeGame extracted its network/load flow into
 * `engineActions.loadGameInitialization`, but the composed action (kept in
 * the hook because its `setState` ordering is load-bearing) must still:
 *   - load the background games / current week from that extracted flow,
 *   - store the home/away teams and userTeamId,
 *   - and enter the coin-toss ceremony phase.
 *
 * This exercises the full hook (not just the extracted pure function) so a
 * regression in the engine's own wiring — not just in engineActions.ts — would
 * be caught.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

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

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as Response;
}

describe('useGameEngine — initializeGame', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // The page started the week's other games on a server timer and paused them until the kickoff;
  // the server now plays them when the game kicks off.
  it('loads the week games, enters the coin-toss ceremony phase and starts no week timer', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { season: { currentWeek: 4 } } })) // season/current
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { status: 'scheduled' } })) // games/:id
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            games: [
              {
                id: 'other-game',
                homeTeamId: 'team-3',
                awayTeamId: 'team-4',
                status: 'scheduled',
                homeScore: 0,
                awayScore: 0,
                homeTeam: { city: 'Green Bay', name: 'Packers', abbreviation: 'GB' },
                awayTeam: { city: 'Chicago', name: 'Bears', abbreviation: 'CHI' },
              },
            ],
          },
        })
      ); // schedule/week/4

    const { result } = renderHook(() => useGameEngine());

    expect(result.current.state.ceremonyPhase).toBe('none');

    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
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
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls.some((url) => url.includes('background-simulation'))).toBe(false);
  });

  it('still surfaces the coin-toss phase and an empty scoreboard when the season lookup fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false)); // season/current fails

    const { result } = renderHook(() => useGameEngine());

    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });

    // The load flow swallows the error (matching the monolith), so the game
    // still becomes playable — it just has no background scoreboard.
    expect(result.current.state.ceremonyPhase).toBe('coin_toss');
    expect(result.current.state.currentWeek).toBe(1);
    expect(result.current.state.backgroundGames).toEqual([]);
    expect(result.current.state.error).toBeNull();
  });
});

describe('useGameEngine — handleCoinTossChoices', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ success: true })));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function tossWonByCaller(userTeamId: string | null) {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, userTeamId);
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
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        jsonResponse(url.endsWith('/kickoff') ? { success: true, data: served } : { success: true })
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // The kickoff shown after the coin toss was drawn in the browser, while the server kicked off
  // to the home team whoever won the toss, so the game went on from another spot or with the
  // other team's offense.
  it("shows the server's opening kickoff to the team the coin toss gave the ball", async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id);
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

    const kickoffCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/kickoff'));
    expect(kickoffCall?.[0]).toContain('/simulation/game/user-game/kickoff');
    expect(JSON.parse(String(kickoffCall?.[1]?.body))).toEqual({ receivingTeam: 'away', snap: 0 });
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
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        jsonResponse(
          url.endsWith('/kickoff')
            ? { success: true, data: served }
            : url.endsWith('/finish')
              ? {
                  success: true,
                  data: {
                    gameState: {
                      homeScore: 24,
                      awayScore: 17,
                      quarter: 4,
                      isCompleted: true,
                      homeByQuarter: [7, 10, 0, 7, 0],
                      awayByQuarter: [3, 7, 7, 0, 0],
                    },
                  },
                }
              : { success: true }
        )
      )
    );
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id);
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

    const finishCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/finish'));
    // The week's other games only move with the live game's plays: pausing or resuming them
    // while it runs was a request the server ignored
    const afterKickoff = fetchMock.mock.calls
      .map(([url]) => String(url))
      .slice(fetchMock.mock.calls.findIndex(([url]) => String(url).endsWith('/kickoff')));
    expect(afterKickoff.filter((url) => /(pause|resume)-background/.test(url))).toEqual([]);
    expect(finishCall?.[0]).toContain('/simulation/game/user-game/finish');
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
  async function simToEndAfterAnAwayMiss(details: Response) {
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
    let snaps = 0;
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/kickoff'))
        return Promise.resolve(jsonResponse({ success: true, data: served }));
      if (url.endsWith('/play')) {
        snaps++;
        return Promise.resolve(
          jsonResponse(
            snaps === 1 ? { success: true, data: awayMissesAFieldGoal } : { success: false }
          )
        );
      }
      if (url.endsWith('/finish'))
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: { gameState: { homeScore: 6, awayScore: 0, quarter: 4, isCompleted: true } },
          })
        );
      if (url.endsWith('/details')) return Promise.resolve(details);
      return Promise.resolve(jsonResponse({ success: true }));
    });
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, AWAY.id);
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
    const state = await simToEndAfterAnAwayMiss(
      jsonResponse({
        success: true,
        data: { boxScore: { home: box(2, 2, 301, 3), away: box(0, 1, 244, 5) } },
      })
    );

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

  it("keeps the browser's numbers when the box score can't be read", async () => {
    const state = await simToEndAfterAnAwayMiss(jsonResponse({}, false));

    expect(state.gameState?.phase).toBe('game_over');
    expect(state.awayTeamStats).toMatchObject({ fieldGoalsMade: 0, fieldGoalAttempts: 1 });
    expect(state.homeTeamStats).toMatchObject({ fieldGoalsMade: 0, fieldGoalAttempts: 0 });
  });
});
