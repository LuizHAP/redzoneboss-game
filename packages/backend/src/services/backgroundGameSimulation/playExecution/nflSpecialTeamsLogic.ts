/**
 * NFL Special Teams Logic - Extracted from old monolith
 * NFL-realistic field goal, punt, and kickoff execution
 */

import { SCORING } from '@endzone/shared/constants/scoring.constants';

import type { PlayResult, BackgroundGameWorker } from '../types';

import { resolvePunt } from '@/simulation/punt';

/**
 * Execute NFL field goal
 */
export function executeNFLFieldGoal(
  worker: BackgroundGameWorker & {
    homeTeamAbbreviation?: string;
    awayTeamAbbreviation?: string;
  }
): PlayResult {
  const roll = Math.random();
  let result = '';
  let points = 0;
  let description = '';

  const teamAbbr =
    worker.possession === 'home'
      ? worker.homeTeamAbbreviation || 'Home'
      : worker.awayTeamAbbreviation || 'Away';

  // Success rate based on distance
  const yardDistance = 100 - worker.yardLine;
  const fgDistance = yardDistance + 17;
  let fgSuccessRate = 0.95;
  if (fgDistance >= 50) fgSuccessRate = 0.5;
  else if (fgDistance >= 40) fgSuccessRate = 0.8;
  else if (fgDistance >= 35) fgSuccessRate = 0.9;

  if (roll < fgSuccessRate) {
    result = 'field_goal';
    points = SCORING.FIELD_GOAL;
    description = `${teamAbbr} field goal is GOOD from ${fgDistance} yards!`;
  } else {
    result = 'missed';
    description = `${teamAbbr} field goal from ${fgDistance} yards is NO GOOD - wide left.`;
  }

  const timeToAdvance = Math.floor(Math.random() * 20) + 15;

  return {
    yards: 0,
    result,
    points,
    description,
    timeElapsed: timeToAdvance,
  };
}

/**
 * Execute NFL punt.
 *
 * [GR-ENGINE-0] Field position is resolved through the shared `resolvePunt`
 * (own-relative, seeded by `worker.rng`) so the receiving team's starting spot
 * is computed the same way everywhere. The receiving spot is carried out on
 * `nextYardLine`; the state machine applies it when possession changes.
 */
export function executeNFLPunt(
  worker: BackgroundGameWorker & {
    homeTeamAbbreviation?: string;
    awayTeamAbbreviation?: string;
  }
): PlayResult {
  const punt = resolvePunt(worker.rng, worker.yardLine);

  const teamAbbr =
    worker.possession === 'home'
      ? worker.homeTeamAbbreviation || 'Home'
      : worker.awayTeamAbbreviation || 'Away';
  const defenseAbbr =
    worker.possession === 'home'
      ? worker.awayTeamAbbreviation || 'Away'
      : worker.homeTeamAbbreviation || 'Home';

  const description = punt.isTouchback
    ? `${teamAbbr} punts ${punt.puntDistance} yards into the end zone. Touchback — ${defenseAbbr} start at their ${punt.receivingYardLine}.`
    : `${teamAbbr} punts ${punt.puntDistance} yards, ${defenseAbbr} returns for ${punt.returnYards} yards to their ${punt.receivingYardLine}.`;
  const timeToAdvance = worker.rng.nextInt(15, 34);

  return {
    // Field position the kicking team surrendered (negative net); kept for the
    // box score. The actual handoff spot travels on `nextYardLine`.
    yards: -punt.netYards,
    result: 'punt',
    points: 0,
    description,
    timeElapsed: timeToAdvance,
    nextYardLine: punt.receivingYardLine,
  };
}

/**
 * Execute NFL kickoff
 */
export function executeNFLKickoff(
  worker: BackgroundGameWorker & {
    homeTeamAbbreviation?: string;
    awayTeamAbbreviation?: string;
  }
): PlayResult {
  const roll = Math.random();
  let yards = 0;
  let result = '';
  let description = '';

  const teamAbbr =
    worker.possession === 'home'
      ? worker.homeTeamAbbreviation || 'Home'
      : worker.awayTeamAbbreviation || 'Away';
  const defenseAbbr =
    worker.possession === 'home'
      ? worker.awayTeamAbbreviation || 'Away'
      : worker.homeTeamAbbreviation || 'Home';

  const isTouchback = roll < 0.15;

  if (isTouchback) {
    result = 'touchback';
    const receivingTeam25Yardline = worker.possession === 'home' ? 75 : 25;
    yards = receivingTeam25Yardline - worker.yardLine;
    description = `${teamAbbr} kicks it deep... Touchback! ${defenseAbbr} will start at their 25.`;
  } else {
    const kickDistance = Math.floor(Math.random() * 15) + 60;
    const returnYards = Math.floor(Math.random() * 40) + 10;
    const startAt = worker.yardLine;
    const endAt = Math.min(99, Math.max(1, startAt + kickDistance - returnYards));
    result = 'kickoff';
    yards = endAt - startAt;
    description = `${teamAbbr} kicks it ${kickDistance} yards, ${defenseAbbr} returns it ${returnYards} yards to the ${100 - endAt}.`;
  }

  const timeToAdvance = Math.floor(Math.random() * 20) + 15;

  return {
    yards,
    result,
    points: 0,
    description,
    timeElapsed: timeToAdvance,
  };
}
