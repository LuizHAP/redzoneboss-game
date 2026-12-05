import { games } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import {
  createMatchEngineInstance,
  type MatchEngineOptions,
} from '@endzone/engine/matchEngine/matchEngine';
import type { SimulationResult } from '@endzone/shared/types/simulation';
import { eq } from 'drizzle-orm';

import { instantLevelResolver } from './instantLevelResolver';
import { prepareTeamRoster } from './prepareTeamRoster';
import { saveSimulationResultIn } from './saveInstantGame';
import { openInjuredPlayerIds } from '../../repositories/injury/injuryRows';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { loadSimulationCalibration } from '../calibration/loadSimulationCalibration';

/**
 * Simulates a game between two teams
 */
export async function simulateGame(
  db: Database,
  gameId: string,
  options?: MatchEngineOptions
): Promise<SimulationResult> {
  // Get game details
  const game = await db.query.games.findFirst({
    where: eq(games.id, gameId),
  });

  if (!game) {
    throw new Error(`Game not found: ${gameId}`);
  }

  // Prevent re-simulating games that already have scores (safety check)
  if (game.status === 'completed' || game.homeScore > 0 || game.awayScore > 0) {
    console.error(
      `[SimulationService] BLOCKED: Refusing to re-simulate game with existing scores ${gameId}`
    );
    console.error(
      `[SimulationService] Game details: ${game.homeTeamId} vs ${game.awayTeamId}, Current Score: ${game.homeScore}-${game.awayScore}, Status: ${game.status}`
    );
    console.error(`[SimulationService] This indicates a duplicate simulation bug`);
    throw new Error(
      `Game ${gameId} already has scores (${game.homeScore}-${game.awayScore}) and cannot be re-simulated`
    );
  }

  console.log(
    `[SimulationService] Starting simulation for game ${gameId} (${game.homeTeamId} vs ${game.awayTeamId})`
  );

  // Prepare rosters
  const scope = await rosterScopeOfSeason(db, game.seasonId);
  const injured =
    scope.careerId === null ? new Set<string>() : await openInjuredPlayerIds(db, scope.careerId);
  const homeRoster = await prepareTeamRoster(db, game.homeTeamId, scope, injured);
  const awayRoster = await prepareTeamRoster(db, game.awayTeamId, scope, injured);

  // No seasonId: given one, the engine writes each play to the season stats, and
  // saveSimulationResult writes the game's totals again.
  const calibration = options?.calibration ?? (await loadSimulationCalibration(db)).calibration;
  const engine = createMatchEngineInstance(gameId, homeRoster, awayRoster, {
    aggressiveness: instantLevelResolver(homeRoster, awayRoster),
    ...options,
    calibration,
    isPostseason: game.playoffRound !== null,
    config: {
      enableDetailedLogging: true,
      enableInjuries: scope.careerId !== null,
      ...options?.config,
    },
  });

  const result = await engine.simulate();

  await db.transaction((tx) => saveSimulationResultIn(tx, result));

  return result;
}

/**
 * Simulates a game quickly without detailed logging (for CPU vs CPU games)
 */
export async function simulateGameQuick(
  db: Database,
  gameId: string,
  seed?: number
): Promise<SimulationResult> {
  return simulateGame(db, gameId, {
    ...(seed !== undefined ? { seed } : {}),
    config: {
      enableDetailedLogging: false,
      simulationSpeed: 'instant',
    },
  });
}
