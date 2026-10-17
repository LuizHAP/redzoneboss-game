import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

const jsonResponse = (body: unknown, ok = true): Response =>
  ({ ok, status: ok ? 200 : 500, json: async () => body }) as Response;

const kickoffToTheAway = {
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
  nextSnap: 1,
};

const awayRun = (nextSnap: number) => ({
  play: {
    quarter: 1,
    time: '14:20',
    down: 1,
    distance: 10,
    yardLine: 30,
    playType: 'run',
    result: 'rush',
    yardsGained: 4,
    points: 0,
    description: 'Runs for 4 yards',
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '13:50',
    possession: 'away',
    isCompleted: false,
  },
  nextDown: { down: 1, distance: 10, yardLine: 34 },
  followUps: [],
  week: [],
  nextSnap,
});

describe('useGameEngine — the snap number', () => {
  let kickoffBodies: unknown[];
  let playSnaps: unknown[];
  let failFirstPlay: boolean;

  beforeEach(() => {
    kickoffBodies = [];
    playSnaps = [];
    failFirstPlay = false;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (url.endsWith('/kickoff')) {
          kickoffBodies.push(JSON.parse(String(init?.body)));
          return Promise.resolve(jsonResponse({ success: true, data: kickoffToTheAway }));
        }
        if (url.endsWith('/play')) {
          const { snap } = JSON.parse(String(init?.body)) as { snap?: number };
          playSnaps.push(snap);
          if (failFirstPlay && playSnaps.length === 1) {
            return Promise.resolve(
              jsonResponse({ success: false, error: 'Database is locked' }, false)
            );
          }
          return Promise.resolve(jsonResponse({ success: true, data: awayRun((snap ?? 0) + 1) }));
        }
        return Promise.resolve(jsonResponse({ success: true }));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function kickOffAFreshGame() {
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
    return result;
  }

  it('kicks off a fresh game as snap 0 and numbers each play from the last answer', async () => {
    const result = await kickOffAFreshGame();
    await waitFor(() => expect(playSnaps.length).toBeGreaterThanOrEqual(2), { timeout: 4000 });
    act(() => result.current.actions.pauseGame());

    expect(kickoffBodies).toEqual([{ receivingTeam: 'away', snap: 0 }]);
    expect(playSnaps.slice(0, 2)).toEqual([1, 2]);
  }, 10_000);

  it('sends the same number again when Try again follows a failed play', async () => {
    failFirstPlay = true;
    const result = await kickOffAFreshGame();
    await waitFor(() => expect(result.current.state.playError).toBe('Database is locked'), {
      timeout: 4000,
    });

    act(() => result.current.actions.resumeGame());
    await waitFor(() => expect(playSnaps.length).toBeGreaterThanOrEqual(2), { timeout: 4000 });
    act(() => result.current.actions.pauseGame());

    expect(playSnaps.slice(0, 2)).toEqual([1, 1]);
  }, 10_000);
});
