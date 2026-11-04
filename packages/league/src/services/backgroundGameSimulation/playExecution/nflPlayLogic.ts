/**
 * NFL Play Logic - Main entry point
 * Orchestrates NFL-realistic play execution using specialized modules
 */

import type { PlayResult, BackgroundGameWorker } from '../types';
import { executeNFLPassPlay } from './nflPassLogic';
import { executeNFLRunPlay } from './nflRunLogic';
import {
  executeNFLScreenPass,
  executeNFLDrawPlay,
  executeNFLPlayAction,
  executeNFLQBSneak,
} from './nflScreenDrawLogic';
import { executeNFLFieldGoal, executeNFLPunt } from './nflSpecialTeamsLogic';

interface PlayerWithOVR {
  id: string;
  ovr: number;
}

/**
 * Weighted random selection based on OVR
 * Higher OVR = higher probability of being selected
 */
export function selectPlayerByOVR(players: PlayerWithOVR[]): string | undefined {
  if (players.length === 0) return undefined;
  const first = players[0];
  if (players.length === 1) return first?.id;

  const totalOVR = players.reduce((sum, p) => sum + p.ovr, 0);
  let random = Math.random() * totalOVR;

  for (const player of players) {
    random -= player.ovr;
    if (random <= 0) return player.id;
  }

  return players[0]?.id;
}

/**
 * Calculate fumble chance based on player OVR and context
 * Returns probability 0-1
 */
export function calculateFumbleChance(playerOVR: number, isInRedZone: boolean): number {
  const baseChance = 0.015;
  const ovrMultiplier = 1 - (playerOVR / 100) * 0.5;
  const redZoneMultiplier = isInRedZone ? 1.2 : 1.0;

  return baseChance * ovrMultiplier * redZoneMultiplier;
}

/**
 * Calculate interception chance based on QB rating and context
 * Returns probability 0-1
 */
export function calculateINTChance(qbOVR: number, isInRedZone: boolean): number {
  const baseChance = 0.025;
  const ovrMultiplier = 1 - (qbOVR / 100) * 0.6;
  const redZoneMultiplier = isInRedZone ? 1.3 : 1.0;

  return baseChance * ovrMultiplier * redZoneMultiplier;
}

/**
 * Execute NFL-realistic play
 * Handles run, pass, field goal, and punt plays.
 * (Kickoffs are resolved by the shared `resolveKickoff` via the Facade, never here.)
 */
export function executeNFLPlay(
  worker: BackgroundGameWorker & {
    homeQB?: string;
    awayQB?: string;
    homeRBs?: string[];
    awayRBs?: string[];
    homeWRs?: string[];
    awayWRs?: string[];
    playerNames?: Map<string, string>;
  },
  playType: string,
  playerOVRs?: Map<string, number>
): PlayResult {
  switch (playType) {
    case 'run':
      return executeNFLRunPlay(worker, playerOVRs);
    case 'pass':
      return executeNFLPassPlay(worker, playerOVRs);
    case 'field_goal':
      return executeNFLFieldGoal(worker);
    case 'punt':
      return executeNFLPunt(worker);
    case 'screen':
      return executeNFLScreenPass(worker, playerOVRs);
    case 'draw':
      return executeNFLDrawPlay(worker, playerOVRs);
    case 'play_action':
      return executeNFLPlayAction(worker, playerOVRs);
    case 'qb_sneak':
      return executeNFLQBSneak(worker);
    default:
      // Default fallback to simple run
      const teamAbbr =
        worker.possession === 'home'
          ? (worker.homeTeamAbbreviation ?? 'Home')
          : (worker.awayTeamAbbreviation ?? 'Away');
      const yards = Math.floor(Math.random() * 5) + 1;
      return {
        yards,
        result: 'run',
        points: 0,
        description: `${teamAbbr} runs for ${yards} yards.`,
        timeElapsed: Math.floor(Math.random() * 20) + 15,
      };
  }
}
