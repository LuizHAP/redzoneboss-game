import { afterEach, describe, expect, it, vi } from 'vitest';

import { executeBackendPlay, type BackendPlayResult } from './executeBackendPlay';
import type { TeamInfo } from './types';
import { watchGame } from './watchedGames';

import { playSnap, served } from '@game/__tests__/mocks/gameActions';

vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
const watchSnap = vi.fn();
vi.mock('@game/server/actions/watch/watchSnap', () => ({
  watchSnap: (input: unknown) => watchSnap(input),
}));

const serve = (data: object) =>
  playSnap.mockResolvedValue(served({ followUps: [], week: [], nextSnap: 1, ...data }));

const team = (id: string, abbreviation: string): TeamInfo => ({
  id,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#111111',
  secondaryColor: '#222222',
});

afterEach(() => {
  playSnap.mockReset();
});

function played(result: BackendPlayResult) {
  if (result.kind !== 'played') throw new Error(`expected a play, got ${result.kind}`);
  return result;
}

// The scoreboard always showed three timeouts a side: the live game took them from a constant
// instead of the server, which now calls them.
describe('a watched game', () => {
  it('reveals the next decided play through the watch action, never playing a snap', async () => {
    const stop = watchGame('watched-1');
    watchSnap.mockResolvedValue({ ok: false, error: 'game_over' });

    const result = await executeBackendPlay(
      'watched-1',
      'auto',
      undefined,
      team('home', 'GB'),
      team('away', 'CHI'),
      { teamId: 'home', isHome: true },
      17
    );
    stop();

    expect(result).toEqual({ kind: 'game_over' });
    expect(watchSnap).toHaveBeenCalledWith({ gameId: 'watched-1', snap: 17 });
    expect(playSnap).not.toHaveBeenCalled();
  });
});

describe('executeBackendPlay', () => {
  it('shows the timeouts the server says each team has left', async () => {
    serve({
      play: {
        quarter: 4,
        time: '1:50',
        down: 1,
        distance: 10,
        yardLine: 30,
        playType: 'run',
        result: 'rush',
        yardsGained: 4,
        description: 'Runs for 4 yards',
        points: 0,
      },
      gameState: {
        homeScore: 14,
        awayScore: 7,
        quarter: 4,
        timeRemaining: '1:44',
        down: 2,
        distance: 6,
        yardLine: 34,
        possession: 'home',
        isCompleted: false,
        homeTimeouts: 3,
        awayTimeouts: 1,
      },
      nextDown: { down: 2, distance: 6, yardLine: 34, possession: 'home' },
    });

    const result = played(
      await executeBackendPlay(
        'game-1',
        'run',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'home-1', isHome: true },
        null
      )
    );

    expect(result.newState.homeTimeouts).toBe(3);
    expect(result.newState.awayTimeouts).toBe(1);
  });

  // The line score stayed at 0 in every quarter while the total went up: the front never
  // took each team's points per quarter from the server.
  it("shows each team's points per quarter as the server keeps them", async () => {
    serve({
      play: {
        quarter: 2,
        time: '0:40',
        down: 1,
        distance: 10,
        yardLine: 81,
        playType: 'pass',
        result: 'touchdown',
        yardsGained: 19,
        description: 'Deep pass for 19 yards TOUCHDOWN!',
        points: 6,
      },
      gameState: {
        homeScore: 21,
        awayScore: 3,
        quarter: 2,
        timeRemaining: '0:31',
        possession: 'away',
        isCompleted: false,
        homeByQuarter: [7, 14, 0, 0, 0],
        awayByQuarter: [0, 3, 0, 0, 0],
      },
      nextDown: { down: 1, distance: 10, yardLine: 30, possession: 'away' },
    });

    const result = played(
      await executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'GB'),
        team('away-1', 'TEN'),
        { teamId: 'home-1', isHome: true },
        null
      )
    );

    expect(result.newState.score).toEqual({
      home: 21,
      away: 3,
      homeByQuarter: [7, 14, 0, 0, 0],
      awayByQuarter: [0, 3, 0, 0, 0],
    });
  });

  // The front guessed the first down from the yards (a catch knocked loose past the sticks was a
  // first down), named the team with the ball 'home' or 'away' instead of by id, put the
  // first-down marker 10 yards from the ball whatever the distance, and dropped the try and
  // the kickoff the server ran after a touchdown.
  it('takes the play, the next down and what followed from the server', async () => {
    const respond = serve;
    respond({
      play: {
        quarter: 2,
        time: '6:10',
        down: 3,
        distance: 4,
        yardLine: 70,
        offense: 'away',
        playType: 'pass',
        result: 'touchdown',
        yardsGained: 30,
        description: 'Kirk completes deep pass for 30 yards TOUCHDOWN!',
        points: 6,
        isFirstDown: false,
        isTurnover: false,
        isSack: false,
        scoringTeam: 'away',
        highlight: { kind: 'touchdown', label: '30-YARD TOUCHDOWN' },
      },
      followUps: [
        {
          playType: 'two_point_conversion',
          result: 'two_point_good',
          description: 'ATL two-point conversion is GOOD!',
          team: 'away',
          points: 2,
          scoringTeam: 'away',
          highlight: { kind: 'two_point', label: '2-PT CONVERSION' },
        },
        {
          playType: 'kickoff',
          result: 'touchback',
          description: 'ATL kicks it deep for a touchback.',
          team: 'away',
          points: 0,
          highlight: null,
        },
      ],
      gameState: {
        homeScore: 7,
        awayScore: 8,
        quarter: 2,
        timeRemaining: '6:02',
        possession: 'home',
        isCompleted: false,
        homeTimeouts: 3,
        awayTimeouts: 3,
      },
      nextDown: { down: 1, distance: 10, yardLine: 35, possession: 'home' },
      week: [{ id: 'g2', homeScore: 3, awayScore: 0, status: 'in_progress', quarter: 2 }],
    });

    const result = played(
      await executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'away-1', isHome: false },
        null
      )
    );

    expect(result.outcome).toMatchObject({ isScoring: true, scoringTeamId: 'away-1' });
    expect(result.newState.possession?.teamId).toBe('home-1');
    expect(result.newState.downAndDistance?.firstDownMarker).toBe(45);
    expect(result.followUpEvents.map((event) => event.description)).toEqual([
      'ATL two-point conversion is GOOD!',
      'ATL kicks it deep for a touchback.',
    ]);
    expect(result.highlights.map((highlight) => highlight.kind)).toEqual([
      'touchdown',
      'two_point',
      'routine',
    ]);
    expect(result.highlights[0]?.path).toEqual({
      segments: [{ kind: 'ground', from: 70, to: 100, team: 'offense' }],
    });
    expect(result.week).toEqual([
      { id: 'g2', homeScore: 3, awayScore: 0, status: 'in_progress', quarter: 2 },
    ]);

    respond({
      play: {
        quarter: 2,
        time: '5:30',
        down: 2,
        distance: 6,
        yardLine: 40,
        offense: 'home',
        playType: 'pass',
        result: 'fumble',
        yardsGained: 12,
        description: 'Completes short pass for 12 yards, FUMBLES! Recovered by defense',
        points: 0,
        isFirstDown: false,
        isTurnover: true,
        isSack: false,
        highlight: { kind: 'fumble', label: 'FUMBLE' },
      },
      gameState: {
        homeScore: 7,
        awayScore: 8,
        quarter: 2,
        timeRemaining: '5:24',
        possession: 'away',
        isCompleted: false,
      },
      nextDown: { down: 1, distance: 10, yardLine: 48, possession: 'away' },
    });
    const fumble = played(
      await executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'home-1', isHome: true },
        null
      )
    );

    expect(fumble.outcome).toMatchObject({ isFirstDown: false, isTurnover: true });
    expect(fumble.event.eventType).toBe('turnover');
    expect(fumble.highlights[0]).toMatchObject({ label: 'FUMBLE', teamIsHome: false });
  });

  it('says whether a play failed or the game was already over, rather than nothing', async () => {
    const call = () =>
      executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'home-1', isHome: true },
        null
      );

    playSnap.mockResolvedValue({ ok: false, error: 'game_over', message: 'Game is over' });
    expect(await call()).toEqual({ kind: 'game_over' });

    playSnap.mockResolvedValue({ ok: false, error: 'failed', message: 'Database is locked' });
    expect(await call()).toEqual({ kind: 'failed', message: 'Database is locked' });

    playSnap.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await call()).toEqual({ kind: 'failed', message: 'Could not reach the server' });
  });

  describe('the snap number', () => {
    const call = (snap: number | null) =>
      executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'home-1', isHome: true },
        snap
      );
    const answer = (extra: object) =>
      serve({
        play: {
          quarter: 1,
          time: '14:20',
          down: 1,
          distance: 10,
          yardLine: 25,
          playType: 'run',
          result: 'rush',
          yardsGained: 3,
          description: 'Runs for 3 yards',
          points: 0,
        },
        gameState: {
          homeScore: 0,
          awayScore: 0,
          quarter: 1,
          timeRemaining: '13:45',
          possession: 'home',
          isCompleted: false,
        },
        nextDown: { down: 2, distance: 7, yardLine: 28 },
        ...extra,
      });

    it('sends the snap it expects and keeps the next one the server names', async () => {
      answer({ nextSnap: 5 });

      const result = played(await call(4));

      expect(playSnap).toHaveBeenCalledWith({ gameId: 'game-1', playType: 'auto', snap: 4 });
      expect(result.nextSnap).toBe(5);
    });

    it('sends no snap when it has none', async () => {
      answer({});

      played(await call(null));

      expect(playSnap).toHaveBeenCalledWith({ gameId: 'game-1', playType: 'auto' });
    });

    it('says the game moved on when the server refuses the snap as stale', async () => {
      playSnap.mockResolvedValue({
        ok: false,
        error: 'stale_snap',
        message: 'The game is at snap 9',
        currentSnap: 9,
      });

      expect(await call(4)).toEqual({ kind: 'stale', currentSnap: 9 });
    });
  });

  // The play was requested with no time limit, so a server that never answered froze the game.
  it('gives up on a play the server does not answer in time', async () => {
    vi.useFakeTimers();
    playSnap.mockReturnValue(new Promise(() => {}));

    const pending = executeBackendPlay(
      'game-1',
      'auto',
      undefined,
      team('home-1', 'TB'),
      team('away-1', 'ATL'),
      { teamId: 'home-1', isHome: true },
      null
    );
    await vi.advanceTimersByTimeAsync(15_000);

    expect(await pending).toEqual({
      kind: 'failed',
      message: 'The server took too long to answer',
    });
    vi.useRealTimers();
  });

  // The play-by-play showed where the ball stopped: a punt from the 31 read "at Packers 17"
  it.each([
    [
      'a punt',
      { down: 4, distance: 14, yardLine: 31, playType: 'punt', result: 'punt' },
      { yardLine: 17, possession: 'away', fieldPosition: 'Own 17' },
      'Own 31',
    ],
    [
      'a holding',
      { down: 1, distance: 10, yardLine: 17, playType: 'run', result: 'penalty' },
      { yardLine: 9, possession: 'home', fieldPosition: 'Own 9' },
      'Own 17',
    ],
    [
      'a missed field goal',
      { down: 4, distance: 10, yardLine: 70, playType: 'field_goal', result: 'missed' },
      { yardLine: 37, possession: 'away', fieldPosition: 'Own 37' },
      'Opp 30',
    ],
  ] as const)('places %s where it was snapped', async (_, play, next, spot) => {
    serve({
      play: {
        quarter: 2,
        time: '9:00',
        yardsGained: 0,
        description: 'play',
        points: 0,
        ...play,
      },
      gameState: {
        homeScore: 0,
        awayScore: 0,
        quarter: 2,
        timeRemaining: '8:50',
        possession: next.possession,
        isCompleted: false,
      },
      nextDown: { down: 1, distance: 10, ...next },
    });

    const result = played(
      await executeBackendPlay(
        'game-1',
        'auto',
        undefined,
        team('home-1', 'GB'),
        team('away-1', 'IND'),
        {
          teamId: 'home-1',
          isHome: true,
        },
        null
      )
    );

    expect(result.event.details.fieldPosition).toBe(spot);
  });
});

describe('a play that hurt a player', () => {
  it('adds an injury event after the play, and none when nobody was hurt', async () => {
    const play = {
      quarter: 2,
      time: '8:12',
      down: 1,
      distance: 10,
      yardLine: 30,
      playType: 'run',
      result: 'rush',
      yardsGained: 4,
      description: 'Runs for 4 yards',
      points: 0,
    };
    const rest = {
      gameState: {
        homeScore: 0,
        awayScore: 0,
        quarter: 2,
        timeRemaining: '8:05',
        down: 2,
        distance: 6,
        yardLine: 34,
        possession: 'home',
        isCompleted: false,
        homeTimeouts: 3,
        awayTimeouts: 3,
      },
      nextDown: { down: 2, distance: 6, yardLine: 34, possession: 'home' },
    };
    const injury = {
      playerId: 'p1',
      playerName: 'A Player',
      side: 'away',
      position: 'WR',
      injury: 'ankle',
      weeks: 2,
    };
    const call = () =>
      executeBackendPlay(
        'game-1',
        'run',
        undefined,
        team('home-1', 'TB'),
        team('away-1', 'ATL'),
        { teamId: 'home-1', isHome: true },
        null
      );

    serve({ play: { ...play, injuries: [injury] }, ...rest });
    const hurt = played(await call());
    serve({ play: { ...play, injuries: [] }, ...rest });
    const none = played(await call());

    expect(hurt.followUpEvents.map((event) => [event.eventType, event.description])).toEqual([
      ['injury', 'A Player is hurt (ankle) and will not return.'],
    ]);
    expect(none.followUpEvents).toEqual([]);
  });
});
