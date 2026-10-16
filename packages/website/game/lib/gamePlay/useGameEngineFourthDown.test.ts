import { act, renderHook, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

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

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response;

const kickoffToTheUser = {
  kickoff: {
    kickDistance: 65,
    returnYards: 0,
    isTouchback: true,
    isReturnTouchdown: false,
    startingYardLine: 30,
    kickingTeam: 'away',
    receivingTeam: 'home',
    description: 'IND kicks it deep for a touchback. GB start at their 30.',
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '15:00',
    down: 1,
    distance: 10,
    yardLine: 30,
    possession: 'home',
    isCompleted: false,
  },
};

const played = (
  play: Record<string, unknown>,
  possession: 'home' | 'away',
  next: { down: number; distance: number; yardLine: number }
) => ({
  play: { quarter: 2, time: '13:00', points: 0, ...play },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 2,
    timeRemaining: '13:00',
    ...next,
    possession,
    isCompleted: false,
  },
  nextDown: { ...next, possession },
  followUps: [],
  week: [],
});

// 4th and 5 at the opponent's 30: a 47-yard field goal
const toFourthDown = played(
  { down: 3, distance: 5, yardLine: 70, playType: 'pass', result: 'incomplete', yardsGained: 0 },
  'home',
  { down: 4, distance: 5, yardLine: 70 }
);

// The kick fails or is downed, and the opponent starts a drive at its own 30
const kickTurnsTheBallOver = (playType: string) =>
  played(
    { down: 4, distance: 5, yardLine: 70, playType, result: 'missed', yardsGained: 0 },
    'away',
    { down: 1, distance: 10, yardLine: 30 }
  );

const opponentRun = played(
  { down: 1, distance: 10, yardLine: 30, playType: 'run', result: 'rush', yardsGained: 4 },
  'away',
  { down: 2, distance: 6, yardLine: 34 }
);

// The user's Field Goal and Punt went out twice, 19 ms apart, and the second ran as the
// opponent's 1st and 10: an 87-yard field goal. StrictMode runs state updaters twice, as `next dev`
// does.
describe("useGameEngine — the user's 4th down decision", () => {
  let playBodies: { playType: string; tacticalDecision?: string }[];

  beforeEach(() => {
    playBodies = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (url.endsWith('/kickoff')) {
          return Promise.resolve(jsonResponse({ success: true, data: kickoffToTheUser }));
        }
        if (url.endsWith('/play')) {
          const body = JSON.parse(String(init?.body)) as (typeof playBodies)[number];
          playBodies.push(body);
          const data =
            body.playType === 'punt' || body.playType === 'field_goal'
              ? kickTurnsTheBallOver(body.playType)
              : playBodies.length === 1
                ? toFourthDown
                : opponentRun;
          return Promise.resolve(jsonResponse({ success: true, data }));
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

  it.each(['field_goal', 'punt'])(
    'sends %s once and leaves the opponent’s next play to the server',
    async (decision) => {
      const { result } = renderHook(() => useGameEngine(), { wrapper: StrictMode });
      await act(async () => {
        await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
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
      await waitFor(() => expect(result.current.state.isAwaitingDecision).toBe(true), {
        timeout: 3000,
      });

      // With another update already queued, as in the running game, React runs the decision's
      // updater while rendering, where StrictMode calls it twice.
      act(() => {
        result.current.actions.setSimulationSpeed('fast');
        result.current.actions.submitDecision(decision);
      });

      // Each play's short replay holds the next snap: the pass that set up 4th down, then the kick
      await waitFor(() => expect(playBodies.length).toBeGreaterThanOrEqual(3), { timeout: 6000 });
      act(() => result.current.actions.pauseGame());
      expect(playBodies.filter((body) => body.playType === decision)).toEqual([
        { playType: decision, tacticalDecision: decision },
      ]);
      expect(playBodies[2]).toEqual({ playType: 'auto' });
    },
    10_000
  );
});
