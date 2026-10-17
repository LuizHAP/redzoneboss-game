import { games, teamStats } from '@endzone/database/schema/schema';
import { and, eq, ne, sql } from 'drizzle-orm';

import type {
  GameCompletionStore,
  GameFinalScore,
  PlayerSeasonStatsStore,
  SeasonRecordStore,
  TeamRecordDelta,
} from './types';

import { getDatabase } from '@/db/connection';
import { playerStatsTrackerService } from '@/services/playerStatsTracker/playerStatsTracker';

type Db = NonNullable<ReturnType<typeof getDatabase>>;

/** Marks games completed and reads their status. */
export function createGameCompletionStore(db: Db): GameCompletionStore {
  return {
    async getStatus(gameId: string) {
      const rows = await db
        .select({ status: games.status })
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1);
      return rows[0] ?? null;
    },
    async markCompleted(gameId: string, score: GameFinalScore, extraFields = {}) {
      const claimed = await db
        .update(games)
        .set({
          status: 'completed',
          homeScore: score.home,
          awayScore: score.away,
          updatedAt: new Date().toISOString(),
          ...extraFields,
        })
        .where(and(eq(games.id, gameId), ne(games.status, 'completed')))
        .returning({ id: games.id });
      return claimed.length > 0;
    },
  };
}

/** Applies, resets, and reads team season records (the standings source). */
export function createSeasonRecordStore(db: Db): SeasonRecordStore {
  return {
    async applyTeamRecordDelta(seasonId: string, delta: TeamRecordDelta) {
      // Ensure the row exists, then increment — safe even if season init didn't
      // create it, and safe to run per game as results come in.
      await db
        .insert(teamStats)
        .values({ teamId: delta.teamId, seasonId })
        .onConflictDoNothing({ target: [teamStats.teamId, teamStats.seasonId] });

      await db
        .update(teamStats)
        .set({
          wins: sql`${teamStats.wins} + ${delta.wins}`,
          losses: sql`${teamStats.losses} + ${delta.losses}`,
          ties: sql`${teamStats.ties} + ${delta.ties}`,
          pointsFor: sql`${teamStats.pointsFor} + ${delta.pointsFor}`,
          pointsAgainst: sql`${teamStats.pointsAgainst} + ${delta.pointsAgainst}`,
          updatedAt: new Date().toISOString(),
        })
        .where(and(eq(teamStats.teamId, delta.teamId), eq(teamStats.seasonId, seasonId)));
    },

    async resetSeason(seasonId: string) {
      await db
        .update(teamStats)
        .set({
          wins: 0,
          losses: 0,
          ties: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(teamStats.seasonId, seasonId));
    },

    async listCompletedGames(seasonId: string) {
      return db
        .select({
          homeTeamId: games.homeTeamId,
          awayTeamId: games.awayTeamId,
          homeScore: games.homeScore,
          awayScore: games.awayScore,
        })
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.status, 'completed')));
    },
  };
}

/** Accumulates player season stats via the shared tracker service. */
export function createPlayerSeasonStatsStore(db: Db): PlayerSeasonStatsStore {
  return {
    incrementGamesPlayed: (playerId, seasonId) =>
      playerStatsTrackerService.incrementGamesPlayed(playerId, seasonId, db),
    addSeasonStats: (playerId, seasonId, updates) =>
      playerStatsTrackerService.batchUpdateStats(playerId, seasonId, updates, db),
  };
}
