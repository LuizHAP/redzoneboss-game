import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SavedPlay } from './readLiveGame';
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

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response;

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
  status: 'in_progress',
  homeScore: 7,
  awayScore: 3,
  homeTeam: { city: 'Green Bay', name: 'Packers', abbreviation: 'GB' },
  awayTeam: { city: 'Chicago', name: 'Bears', abbreviation: 'CHI' },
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
  let urls: string[];
  let playSnaps: unknown[];
  let kickoffBodies: unknown[];
  let state: object;

  beforeEach(() => {
    urls = [];
    playSnaps = [];
    kickoffBodies = [];
    state = saved;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        urls.push(url);
        if (url.endsWith('/schedule/season/current'))
          return Promise.resolve(
            jsonResponse({ success: true, data: { season: { currentWeek: 3 } } })
          );
        if (url.endsWith('/games/open-game'))
          return Promise.resolve(jsonResponse({ success: true, data: { status: 'in_progress' } }));
        if (url.endsWith('/simulation/game/open-game/state'))
          return Promise.resolve(jsonResponse({ success: true, data: state }));
        if (url.endsWith('/schedule/week/3'))
          return Promise.resolve(jsonResponse({ success: true, data: { games: [otherGame] } }));
        if (url.endsWith('/play')) {
          playSnaps.push(JSON.parse(String(init?.body)).snap);
          return Promise.resolve(jsonResponse({ success: true, data: awayRun }));
        }
        if (url.endsWith('/kickoff')) {
          kickoffBodies.push(JSON.parse(String(init?.body)));
          return Promise.resolve(jsonResponse({ success: false }));
        }
        return Promise.resolve(jsonResponse({ success: true }));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function openGame() {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('open-game', HOME, AWAY, AWAY.id);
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
    expect(urls.some((url) => url.endsWith('/reset'))).toBe(false);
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
