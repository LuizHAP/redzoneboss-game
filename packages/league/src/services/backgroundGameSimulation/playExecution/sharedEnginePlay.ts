/**
 * Shared-engine play resolution for the live/background worker.
 *
 * [GR-ENGINE-0] Every simulation must resolve plays through the same engine.
 * This bridges the worker's flat state to the shared `playGenerator` so a live
 * game (and the gradual background sim) draws identical outcomes to MatchEngine.
 *
 * It handles "skill" plays (run/pass and variants) and place-kicks (field goal,
 * extra point). The worker state machine consumes a `result` vocabulary that
 * differs slightly from the shared engine's, so outcomes are mapped back on the
 * way out while the raw `sharedOutcome` rides along for the state transition.
 */
import type { PlayGeneratorInstance } from '@endzone/engine/playGenerator/playGenerator';
import type {
  OffensivePlayCall,
  DefensivePlayCall,
  DownAndDistance,
  GameClock,
  PlayOutcome,
  GameModifiers,
  SimulationTeamRoster,
} from '@endzone/shared/types/simulation';

import type { PlayCall } from '../playExecutionService';
import type { PlayResult, BackgroundGameWorker } from '../types';

const SKILL_PLAYS = new Set<PlayCall>([
  'run',
  'pass',
  'screen',
  'draw',
  'play_action',
  'qb_sneak',
  'kneel',
  'spike',
]);

export function isSkillPlay(playCall: PlayCall): boolean {
  return SKILL_PLAYS.has(playCall);
}

/** The pieces the shared `playGenerator.resolvePlay` needs, built from a worker. */
interface SharedPlayContext {
  playGen: PlayGeneratorInstance;
  offense: SimulationTeamRoster;
  defense: SimulationTeamRoster;
  downAndDistance: DownAndDistance;
  clock: GameClock;
  modifiers: GameModifiers;
  rng: BackgroundGameWorker['rng'];
}

/**
 * Builds the shared resolve-play context from the worker's flat state, or null
 * when shared rosters aren't wired yet (caller falls back to the legacy path).
 */
function buildSharedPlayContext(worker: BackgroundGameWorker): SharedPlayContext | null {
  const playGen = worker.sharedPlayGen;
  const homeRoster = worker.sharedHomeRoster;
  const awayRoster = worker.sharedAwayRoster;
  const modifiers = worker.sharedModifiers;
  const rng = worker.rng;

  if (!playGen || !homeRoster || !awayRoster || !modifiers || !rng) {
    return null;
  }

  const distance = Math.max(1, worker.distance);
  const los = Math.min(99, Math.max(1, worker.yardLine));
  return {
    playGen,
    offense: worker.possession === 'home' ? homeRoster : awayRoster,
    defense: worker.possession === 'home' ? awayRoster : homeRoster,
    downAndDistance: {
      down: Math.min(4, Math.max(1, worker.down)) as 1 | 2 | 3 | 4,
      distance,
      lineOfScrimmage: los,
      firstDownMarker: Math.min(100, los + distance),
    },
    clock: {
      quarter: Math.min(5, Math.max(1, worker.quarter)) as 1 | 2 | 3 | 4 | 5,
      timeRemaining: Math.max(0, worker.timeRemaining),
      playClockRemaining: 40,
      isRunning: true,
    },
    modifiers,
    rng,
  };
}

/**
 * Resolves a skill play via the shared engine. Returns null when the worker has
 * not been wired with shared rosters yet (caller falls back to the legacy path).
 */
export function resolveSkillPlayViaSharedEngine(
  worker: BackgroundGameWorker,
  playCall: PlayCall,
  call?: OffensivePlayCall
): PlayResult | null {
  const ctx = buildSharedPlayContext(worker);
  if (!ctx) return null;

  // The play caller's own call keeps its depth or direction; a bare type gets a random one.
  const offensivePlay = call?.type === playCall ? call : mapOffensivePlay(playCall, ctx.rng);
  const defensivePlay = ctx.playGen.generateDefensivePlayCall(
    ctx.downAndDistance,
    ctx.clock,
    offensivePlay.type
  );
  const outcome = ctx.playGen.resolvePlay(
    offensivePlay,
    defensivePlay,
    ctx.offense,
    ctx.defense,
    ctx.downAndDistance,
    ctx.modifiers
  );

  const result = mapOutcomeToPlayResult(outcome);
  // [GR-ENGINE-0] Carry the raw outcome so the worker's state machine can apply
  // it through the shared GameState instead of its own ad-hoc rules.
  result.sharedOutcome = outcome;
  return result;
}

/** Defense call is irrelevant to place-kicks; a fixed block look keeps the API happy. */
const KICK_DEFENSE: DefensivePlayCall = { type: 'field_goal_block' };

/**
 * Resolves a field-goal attempt through the shared engine (kicker rating +
 * distance + weather), returning null when shared rosters aren't wired.
 *
 * The worker's legacy `result` vocabulary ('field_goal' | 'missed') is kept for
 * DB/UI compatibility, while the raw outcome rides on `sharedOutcome` so the
 * state machine can apply it via the shared `GameState.handleFieldGoal`.
 */
export function resolveFieldGoalViaSharedEngine(worker: BackgroundGameWorker): PlayResult | null {
  const ctx = buildSharedPlayContext(worker);
  if (!ctx) return null;

  const outcome = ctx.playGen.resolvePlay(
    { type: 'field_goal' },
    KICK_DEFENSE,
    ctx.offense,
    ctx.defense,
    ctx.downAndDistance,
    ctx.modifiers
  );

  const result = mapOutcomeToPlayResult(outcome);
  result.result = outcome.result === 'field_goal_good' ? 'field_goal' : 'missed';
  result.sharedOutcome = outcome;
  return result;
}

/**
 * Resolves an extra-point attempt through the shared engine (make/miss decided
 * by the kicker). Returns the raw outcome, or null when rosters aren't wired.
 */
export function resolveExtraPointViaSharedEngine(worker: BackgroundGameWorker): PlayOutcome | null {
  const ctx = buildSharedPlayContext(worker);
  if (!ctx) return null;

  return ctx.playGen.resolvePlay(
    { type: 'extra_point' },
    KICK_DEFENSE,
    ctx.offense,
    ctx.defense,
    ctx.downAndDistance,
    ctx.modifiers
  );
}

/**
 * Resolves a two-point try through the shared engine. Returns the raw outcome, or null when
 * rosters aren't wired.
 */
export function resolveTwoPointViaSharedEngine(worker: BackgroundGameWorker): PlayOutcome | null {
  const ctx = buildSharedPlayContext(worker);
  if (!ctx) return null;

  return ctx.playGen.resolvePlay(
    { type: 'two_point' },
    { type: 'goal_line' },
    ctx.offense,
    ctx.defense,
    ctx.downAndDistance,
    ctx.modifiers
  );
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
    case 'kneel':
      return { type: 'kneel' };
    case 'spike':
      return { type: 'spike' };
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
  if (outcome.defensivePlayerId !== undefined) {
    result.defensivePlayerId = outcome.defensivePlayerId;
  }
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
