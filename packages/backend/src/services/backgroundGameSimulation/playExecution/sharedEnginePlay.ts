/**
 * Shared-engine play resolution for the live/background worker.
 *
 * [GR-ENGINE-0] Every simulation must resolve plays through the same engine.
 * This bridges the worker's flat state to the shared `playGenerator` so a live
 * game (and the gradual background sim) draws identical outcomes to MatchEngine.
 *
 * It only handles "skill" plays (run/pass and variants); special teams still go
 * through the legacy path for now (tracked in [GR-ENGINE-0 status]). The worker
 * state machine consumes a `result` vocabulary that differs slightly from the
 * shared engine's, so outcomes are mapped back on the way out.
 */
import type {
  OffensivePlayCall,
  DownAndDistance,
  GameClock,
  PlayOutcome,
} from '@endzone/shared/types/simulation';

import type { PlayCall } from '../PlayExecutionService';
import type { PlayResult, BackgroundGameWorker } from '../types';

const SKILL_PLAYS = new Set<PlayCall>(['run', 'pass', 'screen', 'draw', 'play_action', 'qb_sneak']);

export function isSkillPlay(playCall: PlayCall): boolean {
  return SKILL_PLAYS.has(playCall);
}

/**
 * Resolves a skill play via the shared engine. Returns null when the worker has
 * not been wired with shared rosters yet (caller falls back to the legacy path).
 */
export function resolveSkillPlayViaSharedEngine(
  worker: BackgroundGameWorker,
  playCall: PlayCall
): PlayResult | null {
  const playGen = worker.sharedPlayGen;
  const homeRoster = worker.sharedHomeRoster;
  const awayRoster = worker.sharedAwayRoster;
  const modifiers = worker.sharedModifiers;
  const rng = worker.rng;

  if (!playGen || !homeRoster || !awayRoster || !modifiers || !rng) {
    return null;
  }

  const offense = worker.possession === 'home' ? homeRoster : awayRoster;
  const defense = worker.possession === 'home' ? awayRoster : homeRoster;

  const distance = Math.max(1, worker.distance);
  const los = Math.min(99, Math.max(1, worker.yardLine));
  const downAndDistance: DownAndDistance = {
    down: Math.min(4, Math.max(1, worker.down)) as 1 | 2 | 3 | 4,
    distance,
    lineOfScrimmage: los,
    firstDownMarker: Math.min(100, los + distance),
  };
  const clock: GameClock = {
    quarter: Math.min(5, Math.max(1, worker.quarter)) as 1 | 2 | 3 | 4 | 5,
    timeRemaining: Math.max(0, worker.timeRemaining),
    playClockRemaining: 40,
    isRunning: true,
  };

  const offensivePlay = mapOffensivePlay(playCall, rng);
  const defensivePlay = playGen.generateDefensivePlayCall(
    downAndDistance,
    clock,
    offensivePlay.type
  );
  const outcome = playGen.resolvePlay(
    offensivePlay,
    defensivePlay,
    offense,
    defense,
    downAndDistance,
    modifiers
  );

  const result = mapOutcomeToPlayResult(outcome);
  // [GR-ENGINE-0] Carry the raw outcome so the worker's state machine can apply
  // it through the shared GameState instead of its own ad-hoc rules.
  result.sharedOutcome = outcome;
  return result;
}

/** Turns the user's coarse play choice into a concrete shared-engine play call. */
function mapOffensivePlay(playCall: PlayCall, rng: BackgroundGameWorker['rng']): OffensivePlayCall {
  switch (playCall) {
    case 'run':
      return { type: 'run', direction: rng.pick(['left', 'middle', 'right']) };
    case 'pass': {
      const r = rng.next();
      const depth = r < 0.55 ? 'short' : r < 0.85 ? 'medium' : 'deep';
      return { type: 'pass', depth };
    }
    case 'screen':
      return {
        type: 'screen',
        direction: rng.pick(['left', 'right']),
        target: rng.next() < 0.6 ? 'rb' : 'wr',
      };
    case 'draw':
      return { type: 'draw' };
    case 'play_action': {
      const r = rng.next();
      const depth = r < 0.4 ? 'short' : r < 0.8 ? 'medium' : 'deep';
      return { type: 'play_action', depth };
    }
    case 'qb_sneak':
      return { type: 'qb_sneak' };
    default:
      return { type: 'run', direction: 'middle' };
  }
}

/**
 * Maps the shared engine's PlayOutcome to the worker's PlayResult, translating
 * the `result` vocabulary the worker state machine expects
 * (see updateGameStateAfterPlay).
 */
function mapOutcomeToPlayResult(outcome: PlayOutcome): PlayResult {
  const result: PlayResult = {
    yards: outcome.yardsGained,
    result: mapResult(outcome.result),
    points: outcome.pointsScored ?? 0,
    description: outcome.description,
    timeElapsed: outcome.timeElapsed,
  };
  if (outcome.primaryPlayerId !== undefined) result.playerId = outcome.primaryPlayerId;
  if (outcome.secondaryPlayerId !== undefined) result.receiverId = outcome.secondaryPlayerId;
  return result;
}

function mapResult(result: string): string {
  switch (result) {
    case 'fumble_lost':
      return 'fumble'; // worker treats 'fumble' as a lost-possession turnover
    case 'fumble':
      return 'rush'; // recovered by the offense — not a turnover
    case 'touchdown':
    case 'interception':
    case 'safety':
      return result;
    default:
      // complete / incomplete / rush / sack — the worker advances by yards
      return result;
  }
}
