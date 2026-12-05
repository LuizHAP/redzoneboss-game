import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SavedPlay, SavedLiveGame } from './readLiveGame';
import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

import { kickoff, playSnap, servedPlay } from '@game/__tests__/mocks/gameActions';
import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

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

const row = (
  play: Partial<SavedPlay> &
    Pick<SavedPlay, 'time' | 'yardLine' | 'playType' | 'result' | 'description'>
): SavedPlay => ({
  quarter: 2,
  down: 1,
  distance: 10,
  yardsGained: 0,
  isScoring: false,
  teamId: AWAY.id,
  ...play,
});

const saved = {
  gameState: {
    homeScore: 10,
    awayScore: 7,
    quarter: 2,
    timeRemaining: '6:12',
    down: 3,
    distance: 4,
    yardLine: 62,
    possession: 'away',
    isCompleted: false,
    homeTimeouts: 2,
    awayTimeouts: 3,
    homeByQuarter: [7, 3, 0, 0, 0],
    awayByQuarter: [0, 7, 0, 0, 0],
  },
  nextDown: { down: 3, distance: 4, yardLine: 62, possession: 'away', fieldPosition: 'Opp 38' },
  plays: [
    row({
      time: '7:30',
      yardLine: 25,
      playType: 'kickoff',
      result: 'touchback',
      teamId: HOME.id,
      description: 'TB kicks it deep for a touchback. ATL start at their 25.',
    }),
    row({
      time: '7:30',
      yardLine: 25,
      playType: 'pass',
      result: 'complete',
      yardsGained: 31,
      description: 'Penix completes deep pass for 31 yards',
    }),
    row({
      time: '6:50',
      yardLine: 56,
      playType: 'run',
      result: 'rush',
      yardsGained: 6,
      description: 'Robinson runs for 6 yards',
    }),
  ],
  week: [{ id: 'other-game', homeScore: 14, awayScore: 3, status: 'in_progress', quarter: 2 }],
  nextSnap: 23,
};

const otherGame = {
  id: 'other-game',
  homeTeamId: 'team-3',
  awayTeamId: 'team-4',
  homeTeamName: 'Green Bay Packers',
  homeTeamAbbr: 'GB',
  homeTeam: teamMarkForTest('GB'),
  awayTeamName: 'Chicago Bears',
  awayTeamAbbr: 'CHI',
  awayTeam: teamMarkForTest('CHI'),
  status: 'in_progress' as const,
  homeScore: 7,
  awayScore: 3,
};

const awayRun = {
  play: {
    quarter: 2,
    time: '6:12',
    down: 3,
    distance: 4,
    yardLine: 62,
    playType: 'run',
    result: 'rush',
    yardsGained: 5,
    points: 0,
    description: 'Robinson runs for 5 yards',
  },
  gameState: { ...saved.gameState, timeRemaining: '5:40', down: 1, distance: 10, yardLine: 67 },
  nextDown: { down: 1, distance: 10, yardLine: 67 },
  followUps: [],
  week: [],
  nextSnap: 24,
};

// Opening a game left in progress reset it: its plays were deleted and it started over from the
// coin toss.
describe('useGameEngine — reopening a game in progress', () => {
  let playSnaps: unknown[];
  let kickoffBodies: unknown[];
  let state: typeof saved;

  beforeEach(() => {
    playSnaps = [];
    kickoffBodies = [];
    state = saved;
    playSnap.mockReset().mockImplementation(async ({ snap }: { snap?: number }) => {
      playSnaps.push(snap);
      return servedPlay(awayRun);
    });
    kickoff
      .mockReset()
      .mockImplementation(async (input: { receivingTeam: string; snap?: number }) => {
        kickoffBodies.push({ receivingTeam: input.receivingTeam, snap: input.snap });
        return { ok: false, error: 'failed' };
      });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function openGame() {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('open-game', HOME, AWAY, AWAY.id, {
        weekGames: [otherGame],
        currentWeek: 3,
        finishedGame: null,
        // The server sends more of the situation than the screen reads.
        liveGame: state.nextSnap > 0 ? (state as SavedLiveGame) : null,
      });
    });
    return result;
  }

  it('shows the game where it stopped, paused, with its plays and the week', async () => {
    const result = await openGame();

    const { state: opened } = result.current;
    expect(opened).toMatchObject({
      ceremonyPhase: 'none',
      coinTossResult: null,
      isPlaying: true,
      isPaused: true,
    });
    expect(opened.gameState).toMatchObject({
      phase: 'normal_play',
      score: {
        home: 10,
        away: 7,
        homeByQuarter: [7, 3, 0, 0, 0],
        awayByQuarter: [0, 7, 0, 0, 0],
      },
      clock: { quarter: 2, timeRemaining: 372 },
      downAndDistance: { down: 3, distance: 4, lineOfScrimmage: 62 },
      possession: { teamId: AWAY.id, isHome: false },
      homeTimeouts: 2,
      awayTimeouts: 3,
    });
    expect(opened.plays.map((play) => play.description)).toEqual(
      saved.plays.map((play) => play.description)
    );
    expect(opened.backgroundGames[0]).toMatchObject({ id: 'other-game', homeScore: 14 });
  });

  it('keeps the levels the server saved, and none for a game saved without them', async () => {
    const levels = {
      home: { level: 'conservative', fixed: false },
      away: { level: 'aggressive', fixed: true },
    };
    state = { ...saved, gameState: { ...saved.gameState, aggressiveness: levels } } as typeof saved;
    const withLevels = await openGame();
    state = saved;
    const without = await openGame();

    expect(withLevels.current.state.aggressiveness).toEqual(levels);
    expect(without.current.state.aggressiveness).toBeNull();
  });

  it('sends the next snap the server named when the player resumes', async () => {
    const result = await openGame();

    act(() => result.current.actions.resumeGame());
    await waitFor(() => expect(playSnaps.length).toBeGreaterThanOrEqual(1), { timeout: 4000 });
    act(() => result.current.actions.pauseGame());

    expect(playSnaps[0]).toBe(23);
  }, 10_000);

  it('opens the coin toss when the server started the game over', async () => {
    state = { ...saved, plays: [], week: [], nextSnap: 0 };
    const result = await openGame();

    expect(result.current.state.ceremonyPhase).toBe('coin_toss');
    expect(result.current.state.gameState).toBeNull();

    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });
    act(() => result.current.actions.proceedToKickoff());
    await waitFor(() => expect(kickoffBodies).toHaveLength(1));

    expect(kickoffBodies[0]).toEqual({ receivingTeam: 'away', snap: 0 });
  });
});
