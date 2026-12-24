import { beforeEach, describe, expect, it, vi } from 'vitest';

import { initialState, type GameEngineState } from './engineState';
import { applyServedKickoff, executeBackendKickoff, type ServedKickoff } from './openingKickoff';

import { kickoff, served } from '@game/__tests__/mocks/gameActions';
import { noteGameStarted } from '@game/lib/analytics/playSession/playSessionStore';
import { askDemoKickoff } from '@game/lib/demoGame/askDemoKickoff';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/lib/analytics/playSession/playSessionStore', () => ({ noteGameStarted: vi.fn() }));
vi.mock('@game/lib/demoGame/askDemoKickoff', () => ({ askDemoKickoff: vi.fn() }));
vi.mock('@game/lib/demoGame/demoGames', () => ({
  isDemoGame: (gameId: string) => gameId.startsWith('demo-'),
}));

const prev: GameEngineState = {
  ...initialState,
  gameId: 'g1',
  homeTeam: {
    id: 'home-1',
    name: 'Bucs',
    city: 'Tampa',
    abbreviation: 'TB',
    primaryColor: '#d50a0a',
    secondaryColor: '#000',
  },
  awayTeam: {
    id: 'away-1',
    name: 'Falcons',
    city: 'Atlanta',
    abbreviation: 'ATL',
    primaryColor: '#a71930',
    secondaryColor: '#000',
  },
  gameState: {
    gameId: 'g1',
    homeTeamId: 'home-1',
    awayTeamId: 'away-1',
    receivingTeamId: 'away-1',
    phase: 'kickoff',
    score: { home: 0, away: 0, homeByQuarter: [0, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
    possession: null,
    downAndDistance: null,
    clock: { quarter: 1, timeRemaining: 900, playClockRemaining: 40, isRunning: false },
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
    isKickoff: true,
  },
};

const returnedForTouchdown: ServedKickoff = {
  kickoff: {
    kickDistance: 65,
    returnYards: 100,
    isTouchback: false,
    isReturnTouchdown: true,
    startingYardLine: 25,
    kickingTeam: 'home',
    receivingTeam: 'away',
    description: 'TB kicks it 65 yards, ATL return it 100 yards for a TOUCHDOWN!',
    highlight: { kind: 'return_touchdown', label: 'KICK RETURN TD' },
  },
  gameState: {
    homeScore: 0,
    awayScore: 7,
    quarter: 1,
    timeRemaining: '14:47',
    down: 1,
    distance: 10,
    yardLine: 25,
    possession: 'away',
    homeByQuarter: [0, 0, 0, 0, 0],
    awayByQuarter: [7, 0, 0, 0, 0],
  },
};

// An opening kickoff run back for a touchdown was logged as a plain return, with no points
// next to a score that jumped by seven.
describe('applyServedKickoff', () => {
  it('puts the points of a return touchdown in the 1st quarter of the line score', () => {
    const next = applyServedKickoff(prev, returnedForTouchdown);

    expect(next.gameState?.score).toEqual({
      home: 0,
      away: 7,
      homeByQuarter: [0, 0, 0, 0, 0],
      awayByQuarter: [7, 0, 0, 0, 0],
    });
  });

  it('logs an opening kickoff run back for a score as a score and replays it on the field', () => {
    const next = applyServedKickoff(prev, returnedForTouchdown);

    expect(next.plays[0]).toMatchObject({
      eventType: 'scoring',
      details: { result: 'return_touchdown', points: 6, isScoring: true },
    });
    expect(next.fieldHighlights).toEqual([
      {
        kind: 'return_touchdown',
        label: 'KICK RETURN TD',
        quarter: 1,
        offenseIsHome: true,
        teamIsHome: false,
        caption: {
          description: 'TB kicks it 65 yards, ATL return it 100 yards for a TOUCHDOWN!',
          offense: 'home',
        },
      },
    ]);
  });

  // Only a return touchdown reached the field, so the game's first kick was never seen.
  it('replays an opening kickoff run back, with its path and its badge', () => {
    const returned: ServedKickoff = {
      ...returnedForTouchdown,
      kickoff: {
        ...returnedForTouchdown.kickoff,
        returnYards: 27,
        isReturnTouchdown: false,
        startingYardLine: 27,
        description: 'TB kicks it 68 yards, ATL return it 27 yards to their 27.',
        highlight: null,
        path: {
          segments: [
            { kind: 'kick', from: 35, to: 103, team: 'offense' },
            { kind: 'ground', from: 103, to: 73, team: 'defense' },
          ],
        },
      },
    };

    expect(applyServedKickoff(prev, returned).fieldHighlights).toEqual([
      {
        kind: 'routine',
        label: '',
        quarter: 1,
        offenseIsHome: true,
        teamIsHome: true,
        path: returned.kickoff.path,
        snap: { lineOfScrimmage: 35, firstDownMarker: null },
        routine: { badge: [{ team: 'away' }, ' RET 30 · OWN 27'], team: 'away' },
        caption: {
          description: 'TB kicks it 68 yards, ATL return it 27 yards to their 27.',
          offense: 'home',
        },
      },
    ]);
  });

  it("keeps each team's level from the kickoff, so the menu can fix one before the first snap", () => {
    const levels = {
      home: { level: 'balanced' as const, fixed: false },
      away: { level: 'balanced' as const, fixed: false },
    };
    const served = {
      ...returnedForTouchdown,
      gameState: { ...returnedForTouchdown.gameState, aggressiveness: levels },
    };

    expect(applyServedKickoff(prev, served).aggressiveness).toEqual(levels);
    expect(applyServedKickoff(prev, returnedForTouchdown).aggressiveness).toBeNull();
  });

  it('replays an opening touchback', () => {
    const touchback: ServedKickoff = {
      ...returnedForTouchdown,
      kickoff: {
        ...returnedForTouchdown.kickoff,
        returnYards: 0,
        isTouchback: true,
        isReturnTouchdown: false,
        startingYardLine: 35,
        highlight: null,
        path: { segments: [{ kind: 'kick', from: 35, to: 104, team: 'offense' }] },
      },
    };

    expect(applyServedKickoff(prev, touchback).fieldHighlights[0]?.routine?.badge).toEqual([
      'TOUCHBACK',
    ]);
  });
});

describe('executeBackendKickoff', () => {
  beforeEach(() => {
    kickoff.mockReset();
    kickoff.mockResolvedValue(served({ ...returnedForTouchdown, nextSnap: 1 }));
    vi.mocked(noteGameStarted).mockReset();
  });

  it('kicks off a fresh game as snap 0 and keeps the next number', async () => {
    const answer = await executeBackendKickoff('g1', 'away', 0);

    expect(kickoff).toHaveBeenCalledWith({ gameId: 'g1', receivingTeam: 'away', snap: 0 });
    expect(answer?.nextSnap).toBe(1);
  });

  it('sends no snap when it has none', async () => {
    await executeBackendKickoff('g1', 'home', null);

    expect(kickoff).toHaveBeenCalledWith({ gameId: 'g1', receivingTeam: 'home' });
  });

  it('has no kickoff when the server refuses it', async () => {
    kickoff.mockResolvedValue({ ok: false, error: 'not_allowed' });

    expect(await executeBackendKickoff('g1', 'home', 0)).toBeNull();
  });

  it('counts a game started in the visit for a served kickoff, a retried one too', async () => {
    await executeBackendKickoff('g1', 'away', 0);
    kickoff.mockResolvedValue(served({ ...returnedForTouchdown, nextSnap: 1, replayed: true }));
    await executeBackendKickoff('g1', 'away', 0);
    expect(vi.mocked(noteGameStarted).mock.calls).toEqual([['g1'], ['g1']]);

    kickoff.mockResolvedValue({ ok: false, error: 'not_allowed' });
    await executeBackendKickoff('g1', 'away', 0);
    kickoff.mockRejectedValue(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await executeBackendKickoff('g1', 'away', 0);

    expect(noteGameStarted).toHaveBeenCalledTimes(2);
  });
});

describe('executeBackendKickoff for a demo game', () => {
  beforeEach(() => {
    kickoff.mockReset();
    vi.mocked(noteGameStarted).mockReset();
    vi.mocked(askDemoKickoff).mockReset();
  });

  it('asks the demo step and not the live action, and does not count a started game', async () => {
    vi.mocked(askDemoKickoff).mockResolvedValue(
      served({ ...returnedForTouchdown, nextSnap: 1 }) as never
    );

    const answer = await executeBackendKickoff('demo-1', 'home', 0);

    expect(askDemoKickoff).toHaveBeenCalledWith('demo-1', 'home', 0);
    expect(kickoff).not.toHaveBeenCalled();
    expect(noteGameStarted).not.toHaveBeenCalled();
    expect(answer?.nextSnap).toBe(1);
  });

  it('has no kickoff when the demo step refuses it', async () => {
    vi.mocked(askDemoKickoff).mockResolvedValue({ ok: false, error: 'not_allowed' });

    expect(await executeBackendKickoff('demo-1', 'home', 0)).toBeNull();
  });
});
