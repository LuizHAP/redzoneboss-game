/**
 * Live/background state-machine adapter.
 *
 * [GR-ENGINE-0] Every simulation must transition game state through the SAME
 * rules. The background/live worker keeps a flat, DB-friendly state shape, but
 * the per-play rules (down & distance, first downs, turnovers, turnover on
 * downs, touchdowns and field position after a change of possession) are the
 * shared `GameState` functions MatchEngine uses.
 *
 * This adapter builds a shared `SimulationGameState` from the worker's flat
 * fields, applies a skill-play `PlayOutcome` through `GameState.applyPlayResult`,
 * and projects the result back onto the worker. The clock stays under the
 * worker's control (seeded high here so the shared quarter logic never fires),
 * so this slice only unifies the *play* rules — scoring plumbing (extra points,
 * kickoffs) and the clock remain the worker's responsibility.
 */
import { createGameStateFromJSON } from '@endzone/engine/gameState';
import type { SimulationGameState, PlayOutcome } from '@endzone/shared/types/simulation';

import type { BackgroundGameWorker } from '../types';

/**
 * What the shared engine did with the play, so the Facade knows which
 * follow-up plumbing to run (extra point + kickoff, free kick, possession
 * bookkeeping, or nothing).
 */
export type LiveTransitionKind = 'touchdown' | 'safety' | 'turnover' | 'first_down' | 'next_down';

export interface LiveTransition {
  kind: LiveTransitionKind;
  /** True when the ball changed hands (turnover or turnover on downs). */
  possessionChanged: boolean;
}

const clampYardLine = (n: number): number => Math.min(99, Math.max(1, n));

/** Builds a shared game state that mirrors the worker's current situation. */
function buildSharedState(
  worker: BackgroundGameWorker,
  lineOfScrimmage: number
): SimulationGameState {
  const isHome = worker.possession === 'home';
  const distance = Math.max(1, worker.distance);
  return {
    gameId: worker.gameId,
    homeTeamId: worker.homeTeamId,
    awayTeamId: worker.awayTeamId,
    phase: 'normal_play',
    // Seeded high so the shared clock logic never flips the quarter here — the
    // worker owns the clock in this slice.
    clock: {
      quarter: Math.min(5, Math.max(1, worker.quarter)) as 1 | 2 | 3 | 4 | 5,
      timeRemaining: 15 * 60,
      playClockRemaining: 40,
      isRunning: true,
    },
    score: {
      home: worker.homeScore,
      away: worker.awayScore,
      homeByQuarter: [0, 0, 0, 0, 0],
      awayByQuarter: [0, 0, 0, 0, 0],
    },
    possession: {
      teamId: isHome ? worker.homeTeamId : worker.awayTeamId,
      isHome,
      driveNumber: 0,
      drivePlays: 0,
      driveYards: 0,
      driveStartTime: 15 * 60,
      driveStartYardLine: lineOfScrimmage,
    },
    downAndDistance: {
      down: Math.min(4, Math.max(1, worker.down)) as 1 | 2 | 3 | 4,
      distance,
      lineOfScrimmage,
      firstDownMarker: Math.min(100, lineOfScrimmage + distance),
    },
    isKickoff: false,
    receivingTeamId: null,
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
  };
}

/** Copies down/distance/field-position/possession/score from shared state onto the worker. */
function projectOntoWorker(worker: BackgroundGameWorker, state: SimulationGameState): void {
  const dd = state.downAndDistance;
  if (dd) {
    worker.down = dd.down;
    worker.distance = dd.distance;
    worker.yardLine = dd.lineOfScrimmage;
  }
  if (state.possession) {
    worker.possession = state.possession.isHome ? 'home' : 'away';
  }
  worker.homeScore = state.score.home;
  worker.awayScore = state.score.away;
}

/**
 * Applies a skill-play outcome to the worker through the shared `GameState`.
 *
 * A safety (offense tackled in its own end zone) is intentionally NOT applied
 * here: the shared `handleSafety` sets possession to null for the ensuing free
 * kick, which the worker cannot represent. The caller detects the returned
 * `'safety'` kind and runs the worker's free-kick path instead, leaving the
 * worker state untouched.
 */
export function applySkillOutcome(
  worker: BackgroundGameWorker,
  outcome: PlayOutcome
): LiveTransition {
  const losBefore = clampYardLine(worker.yardLine);
  const newLOS = losBefore + outcome.yardsGained;
  const isTouchdown = outcome.isScoring && outcome.scoringType === 'touchdown';

  // Safety: leave the worker as-is; the Facade scores + free-kicks.
  if (newLOS <= 0 && !isTouchdown) {
    return { kind: 'safety', possessionChanged: true };
  }

  const possessionBefore = worker.possession;
  const state = buildSharedState(worker, losBefore);
  const gameState = createGameStateFromJSON(state);

  gameState.applyPlayResult(outcome);
  const next = gameState.getState();
  projectOntoWorker(worker, next);

  const possessionChanged = worker.possession !== possessionBefore;

  if (isTouchdown) {
    return { kind: 'touchdown', possessionChanged: false };
  }
  if (outcome.isTurnover || possessionChanged) {
    // Explicit turnover, or a turnover on downs the shared engine applied.
    return { kind: 'turnover', possessionChanged: true };
  }
  if (outcome.isFirstDown || next.downAndDistance?.down === 1) {
    return { kind: 'first_down', possessionChanged: false };
  }
  return { kind: 'next_down', possessionChanged: false };
}

/**
 * Applies a field-goal outcome to the worker through the shared
 * `GameState.handleFieldGoal`, so both a made kick (score + kickoff to follow)
 * and a miss (turnover on downs at the spot, own-relative) obey the exact same
 * rule as MatchEngine.
 *
 * On a MAKE, only the score is projected back — possession stays with the
 * scoring team so the caller can run the kickoff (the shared state parks
 * possession as null pending the kickoff, which the worker cannot represent).
 * On a MISS, possession + field position are projected from the shared
 * turnover-on-downs.
 *
 * @returns true when the field goal was good.
 */
export function applyFieldGoalOutcome(worker: BackgroundGameWorker, outcome: PlayOutcome): boolean {
  const made = outcome.result === 'field_goal_good';
  const state = buildSharedState(worker, clampYardLine(worker.yardLine));
  const gameState = createGameStateFromJSON(state);

  gameState.handleFieldGoal(made);
  const next = gameState.getState();

  if (made) {
    worker.homeScore = next.score.home;
    worker.awayScore = next.score.away;
  } else {
    projectOntoWorker(worker, next);
  }
  return made;
}

/**
 * Advances the quarter through the shared clock rule when regulation time in a
 * quarter (1-3) expires, writing the new quarter + clock back onto the worker.
 *
 * Returns `'halftime'` when the 2nd half is about to begin (so the caller runs
 * the halftime kickoff) or `'continue'` when the SAME drive carries across the
 * quarter boundary — Q1→Q2 and Q3→Q4 — exactly like the NFL (no kickoff).
 *
 * [GR-ENGINE-0] The quarter, clock and phase are computed by the SAME shared
 * `handleEndOfQuarter` MatchEngine uses, reached here via `elapseTime`.
 */
export function advanceQuarterViaSharedClock(
  worker: BackgroundGameWorker
): 'continue' | 'halftime' {
  const state = buildSharedState(worker, clampYardLine(worker.yardLine));
  state.clock.timeRemaining = 1;
  const gameState = createGameStateFromJSON(state);
  gameState.elapseTime(1); // crosses zero -> shared handleEndOfQuarter fires
  const next = gameState.getState();
  worker.quarter = next.clock.quarter;
  worker.timeRemaining = next.clock.timeRemaining;
  return next.phase === 'halftime' ? 'halftime' : 'continue';
}
