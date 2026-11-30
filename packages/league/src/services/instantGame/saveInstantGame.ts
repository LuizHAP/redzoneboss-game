import { games, plays, teamGameStats } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import type { SimulationResult } from '@endzone/shared/types/simulation';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import {
  createGameCompletionStore,
  createPlayerSeasonStatsStore,
  createSeasonRecordStore,
} from '../../domains/season/recordGameResult/drizzleSeasonStores';
import { recordGameResult } from '../../domains/season/recordGameResult/recordGameResult';
import { toPlayerSeasonUpdates } from '../../domains/season/recordGameResult/toPlayerSeasonUpdates';
import type { RecordGameResultDeps } from '../../domains/season/recordGameResult/types';
import { recordGameInjuries } from '../injury/recordGameInjuries';

/**
 * Builds the season-domain dependencies for the instant/bulk simulation path.
 * The MatchEngine path funnels game completion, team records, and player season
 * stats through the same {@link recordGameResult} writer as the live path.
 */
function buildRecordGameResultDeps(db: Database): RecordGameResultDeps {
  return {
    gameStore: createGameCompletionStore(db),
    recordStore: createSeasonRecordStore(db),
    playerStatsStore: createPlayerSeasonStatsStore(db),
  };
}

function playerIdOf(play: object): string | null {
  const id = (play as { primaryPlayerId?: string }).primaryPlayerId;
  return id !== undefined && id !== '' ? id : null;
}

/**
 * Saves simulation results to the database.
 *
 * The shared concern — completing the game, updating both teams' season record,
 * and persisting player season stats — is delegated to the season domain's
 * {@link recordGameResult} (the single writer both engines share). Only the
 * instant-path extras (box-score team stats and scoring plays) stay here. All of
 * it is saved in one transaction, or none of it.
 */
export async function saveSimulationResultIn(
  db: Database,
  result: SimulationResult
): Promise<void> {
  const game = await db.query.games.findFirst({ where: eq(games.id, result.gameId) });
  if (!game) return;

  await recordGameResult(buildRecordGameResultDeps(db), {
    gameId: result.gameId,
    seasonId: game.seasonId,
    homeTeamId: result.homeTeamId,
    awayTeamId: result.awayTeamId,
    finalScore: result.finalScore,
    extraGameFields: { quarter: 4, timeRemaining: '0:00' },
    playerSeasonUpdates: result.playerStats.map((p) => ({
      playerId: p.playerId,
      updates: toPlayerSeasonUpdates(p),
    })),
  });

  await recordGameInjuries(db, result.gameId, result.injuries ?? []);

  // Instant-path extras: box-score team game stats and scoring plays.
  await saveTeamGameStats(db, result.homeTeamStats, result.gameId);
  await saveTeamGameStats(db, result.awayTeamStats, result.gameId);

  for (const play of result.scoringPlays) {
    await db.insert(plays).values({
      id: uuidv4(),
      gameId: result.gameId,
      quarter: play.quarter,
      time: play.time,
      down: 1,
      distance: 0,
      yardLine: 0,
      playType: 'run', // Simplified
      result: play.description,
      yardsGained: 0,
      description: play.description,
      teamId: result.homeTeamId, // Simplified
      playerId: playerIdOf(play),
      isScoring: true,
    });
  }
}

/**
 * Saves team game statistics
 */
async function saveTeamGameStats(
  db: Database,
  stats: {
    teamId: string;
    totalYards: number;
    passingYards: number;
    rushingYards: number;
    turnovers: number;
    timeOfPossessionSeconds: number;
    firstDowns: number;
    thirdDownConversions: number;
    thirdDownAttempts: number;
    penalties: number;
    penaltyYards: number;
    passingTouchdowns: number;
    rushingTouchdowns: number;
    receivingTouchdowns: number;
    returnTouchdowns: number;
    fieldGoalsMade: number;
    fieldGoalAttempts: number;
    possessions: number;
  },
  gameId: string
): Promise<void> {
  await db
    .insert(teamGameStats)
    .values({
      id: uuidv4(),
      gameId,
      teamId: stats.teamId,
      totalYards: stats.totalYards,
      passingYards: stats.passingYards,
      rushingYards: stats.rushingYards,
      turnovers: stats.turnovers,
      timeOfPossession: formatSeconds(stats.timeOfPossessionSeconds),
      firstDowns: stats.firstDowns,
      thirdDownConversions: stats.thirdDownConversions,
      thirdDownAttempts: stats.thirdDownAttempts,
      penalties: stats.penalties,
      penaltyYards: stats.penaltyYards,
      passingTouchdowns: stats.passingTouchdowns,
      rushingTouchdowns: stats.rushingTouchdowns,
      receivingTouchdowns: stats.receivingTouchdowns,
      returnTouchdowns: stats.returnTouchdowns,
      fieldGoalsMade: stats.fieldGoalsMade,
      fieldGoalsAttempted: stats.fieldGoalAttempts,
      possessions: stats.possessions,
    })
    .onConflictDoNothing();
}

function formatSeconds(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
