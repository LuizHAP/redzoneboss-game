import {
  games,
  playerStats,
  plays,
  seasons,
  teamGameStats,
  teamStats,
} from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { resolveCurrentSeasonId } from './resolveCurrentSeasonId';
import { SeasonManagementService } from './seasonManagementService';
import { NotFoundError } from '../../errors/apiError';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';
import { scheduleSeason } from '../schedule/scheduleSeason';
import { createScheduleGenerator } from '../scheduleGenerator/generateSeasonSchedule';

// Plays and box scores reference the games, so they go first.
async function deleteSeasonGames(tx: Database, seasonId: string): Promise<void> {
  const seasonGames = await tx
    .select({ id: games.id })
    .from(games)
    .where(eq(games.seasonId, seasonId));
  for (const game of seasonGames) {
    await tx.delete(plays).where(eq(plays.gameId, game.id));
  }
  for (const game of seasonGames) {
    await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, game.id));
  }
  await tx.delete(games).where(eq(games.seasonId, seasonId));
  await tx.delete(teamStats).where(eq(teamStats.seasonId, seasonId));
  await tx.delete(playerStats).where(eq(playerStats.seasonId, seasonId));
}

export async function resetSeason(db: Database, request: { seasonId?: string | undefined }) {
  const targetSeasonId = await resolveCurrentSeasonId(db, request.seasonId);
  if (targetSeasonId === null) {
    throw NotFoundError('No season found');
  }
  const [season] = await db.select().from(seasons).where(eq(seasons.id, targetSeasonId)).limit(1);
  if (season === undefined) {
    throw NotFoundError('Season not found');
  }

  return db.transaction(async (tx) => {
    const seasonManagementService = new SeasonManagementService(
      new DrizzleGameRepository(tx),
      new DrizzleTeamRepository(tx),
      new DrizzleSeasonRepository(tx)
    );
    const reset = await seasonManagementService.resetSeason(
      targetSeasonId,
      season.year,
      (seasonId) => deleteSeasonGames(tx, seasonId),
      async (stats) => {
        await tx.insert(teamStats).values(stats).onConflictDoNothing();
      },
      async (seasonId, seasonYear) => {
        if (season.careerId !== null) {
          return { gamesGenerated: await scheduleSeason(tx, season), teamsScheduled: 32 };
        }
        return createScheduleGenerator(tx).generate({
          seasonId,
          startDate: season.startDate ?? new Date(seasonYear, 8, 8).toISOString(),
        });
      }
    );
    await tx
      .update(seasons)
      .set({ status: 'regular', currentWeek: 1, updatedAt: new Date().toISOString() })
      .where(eq(seasons.id, targetSeasonId));
    return reset;
  });
}
