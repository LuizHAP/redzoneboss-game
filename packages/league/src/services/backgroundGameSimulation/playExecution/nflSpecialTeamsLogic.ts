/**
 * NFL Special Teams Logic - Extracted from old monolith
 * NFL-realistic field goal, punt, and kickoff execution
 */

import { specialTeamsPlayer } from '@endzone/engine/playGenerator/helpers/specialTeamsPlayer';
import { resolvePunt } from '@endzone/engine/punt/punt';
import { SCORING } from '@endzone/shared/constants/scoring.constants';

import { calibrationOfWorker } from '../calibrationOfWorker';
import type { PlayResult, BackgroundGameWorker } from '../types';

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
      ? (worker.homeTeamAbbreviation ?? 'Home')
      : (worker.awayTeamAbbreviation ?? 'Away');

  // Success rate based on distance
  const yardDistance = 100 - worker.yardLine;
  const fgDistance = yardDistance + 17;
  let fgSuccessRate = 0.95;
  if (fgDistance >= 50) fgSuccessRate = 0.5;
  else if (fgDistance >= 40) fgSuccessRate = 0.8;
  else if (fgDistance >= 35) fgSuccessRate = 0.9;

  if (fgDistance > calibrationOfWorker(worker).FIELD_GOAL.RECORD_DISTANCE) fgSuccessRate = 0;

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
      ? (worker.homeTeamAbbreviation ?? 'Home')
      : (worker.awayTeamAbbreviation ?? 'Away');
  const defenseAbbr =
    worker.possession === 'home'
      ? (worker.awayTeamAbbreviation ?? 'Away')
      : (worker.homeTeamAbbreviation ?? 'Home');
  const punter = specialTeamsPlayer(
    worker.possession === 'home' ? worker.sharedHomeRoster : worker.sharedAwayRoster,
    'p'
  );
  const puntedBy = punter?.lastName ?? teamAbbr;

  const description = punt.isTouchback
    ? `${puntedBy} punts ${punt.puntDistance} yards into the end zone. Touchback — ${defenseAbbr} start at their ${punt.receivingYardLine}.`
    : punt.isReturnTouchdown
      ? `${puntedBy} punts ${punt.puntDistance} yards, ${defenseAbbr} returns it ${punt.returnYards} yards for a TOUCHDOWN!`
      : punt.isFairCatch
        ? `${puntedBy} punts ${punt.puntDistance} yards, fair catch by ${defenseAbbr} at their ${punt.receivingYardLine}.`
        : `${puntedBy} punts ${punt.puntDistance} yards, ${defenseAbbr} returns for ${punt.returnYards} yards to their ${punt.receivingYardLine}.`;
  return {
    // Field position the kicking team surrendered (negative net); kept for the
    // box score. The actual handoff spot travels on `nextYardLine`.
    yards: -punt.netYards,
    result: punt.isReturnTouchdown ? 'return_touchdown' : 'punt',
    points: punt.isReturnTouchdown ? 6 : 0,
    description,
    timeElapsed: punt.timeElapsed,
    nextYardLine: punt.receivingYardLine,
    kickYards: punt.puntDistance,
    returnYards: punt.isTouchback ? 0 : punt.returnYards,
    punt: {
      isTouchback: punt.isTouchback,
      isFairCatch: punt.isFairCatch,
      isReturnTouchdown: punt.isReturnTouchdown,
    },
    ...(punter ? { playerId: punter.id } : {}),
  };
}
