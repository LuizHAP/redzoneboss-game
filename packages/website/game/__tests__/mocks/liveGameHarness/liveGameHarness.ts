import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { vi } from 'vitest';

import { freshGame } from '../gameActions';
import type { LiveSpeed } from './types';

import { replayPause } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight, GameActionsValue, TeamInfo } from '@game/lib/gamePlay/types';
import { useGameEngine } from '@game/lib/gamePlay/useGameEngine';

export const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

export const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Lions',
  city: 'Detroit',
  abbreviation: 'DET',
  primaryColor: '#0076B6',
  secondaryColor: '#B0B7BC',
};

// Small steps: React renders, and so updates stateRef, only when an act() ends
const STEP_MS = 25;
const PLAY_DELAY: Record<LiveSpeed, number> = { fast: 500, detailed: 4000 };

/** How long the engine waits before the next snap at a speed, after a play with these highlights. */
export const expectedWait = (speed: LiveSpeed, highlights: FieldHighlight[]) =>
  PLAY_DELAY[speed] + replayPause(speed, highlights);

/** The live game's engine under fake timers, with the fake time each play appeared on screen. */
export function renderLiveGame({ strict }: { strict: boolean }) {
  vi.useFakeTimers();
  const shown: { at: number; highlights: FieldHighlight[] }[] = [];
  const pausedAt: number[] = [];
  let lastOutcome: unknown = null;
  let wasPaused = false;

  const { result } = renderHook(
    () => {
      const engine = useGameEngine();
      const { lastPlayOutcome, fieldHighlights, isPaused } = engine.state;
      if (lastPlayOutcome !== null && lastPlayOutcome !== lastOutcome) {
        lastOutcome = lastPlayOutcome;
        shown.push({ at: Date.now(), highlights: fieldHighlights });
      }
      if (isPaused && !wasPaused) pausedAt.push(Date.now());
      wasPaused = isPaused;
      return engine;
    },
    strict ? { wrapper: StrictMode } : {}
  );

  const state = () => result.current.state;

  const run = (action: (actions: GameActionsValue) => void) => {
    act(() => {
      action(result.current.actions);
    });
  };

  const advance = async (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += STEP_MS) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(Math.min(STEP_MS, ms - elapsed));
      });
    }
  };

  const waitUntil = async (predicate: () => boolean, maxMs: number) => {
    for (let elapsed = 0; !predicate(); elapsed += STEP_MS) {
      if (elapsed >= maxMs) throw new Error(`Still waiting after ${maxMs} ms`);
      await advance(STEP_MS);
    }
  };

  const initialize = () =>
    act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id, freshGame);
    });

  const tossCoin = () =>
    run((actions) =>
      actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      })
    );

  const kickOff = async () => {
    run((actions) => actions.proceedToKickoff());
    await waitUntil(() => state().ceremonyPhase === 'kickoff_result', 2_000);
  };

  /** Starts a game and lets it run at the speed until the given number of plays has shown. */
  const start = async ({ speed, playsShown = 2 }: { speed: LiveSpeed; playsShown?: number }) => {
    await initialize();
    tossCoin();
    await kickOff();
    run((actions) => actions.proceedToGamePlay());
    if (speed !== 'fast') run((actions) => actions.setSimulationSpeed(speed));
    await waitUntil(() => shown.length >= playsShown, 30_000);
  };

  const shownAfter = (time: number) => shown.filter((play) => play.at > time);

  return {
    state,
    run,
    advance,
    waitUntil,
    initialize,
    tossCoin,
    kickOff,
    start,
    shownPlays: () => [...shown],
    shownAfter,
    pausedAt,
  };
}
