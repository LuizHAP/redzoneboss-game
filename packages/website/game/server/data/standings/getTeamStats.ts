import 'server-only';

import { games, teamGameStats } from '@endzone/database/schema/games';
import { teams } from '@endzone/database/schema/teams';
import { DrizzleTeamStatsRepository } from '@endzone/league/repositories/stats/drizzleTeamStatsRepository';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';
import { and, eq, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

import type { TeamDetails } from './types';

import { getDatabase } from '@game/server/db/database';

const total = (column: AnyPgColumn) => sql<number>`COALESCE(SUM(${column}), 0)`.mapWith(Number);

export async function getTeamStats(teamId: string): Promise<TeamDetails | null> {
  const db = getDatabase();
  const [[team], seasonStats, currentSeasonId] = await Promise.all([
    db.select().from(teams).where(eq(teams.id, teamId)).limit(1),
    new DrizzleTeamStatsRepository(db).findByTeam(teamId),
    resolveCurrentSeasonId(db),
  ]);
  if (team === undefined) {
    return null;
  }
  const seasonId = currentSeasonId ?? seasonStats[0]?.seasonId ?? null;
  const [aggregateStats] = await db
    .select({
      totalYards: total(teamGameStats.totalYards),
      passingYards: total(teamGameStats.passingYards),
      rushingYards: total(teamGameStats.rushingYards),
      fieldGoalsMade: total(teamGameStats.fieldGoalsMade),
      fieldGoalsAttempted: total(teamGameStats.fieldGoalsAttempted),
      turnovers: total(teamGameStats.turnovers),
      firstDowns: total(teamGameStats.firstDowns),
      thirdDownConversions: total(teamGameStats.thirdDownConversions),
      thirdDownAttempts: total(teamGameStats.thirdDownAttempts),
      penalties: total(teamGameStats.penalties),
      penaltyYards: total(teamGameStats.penaltyYards),
      gamesPlayed: sql<number>`COUNT(DISTINCT ${teamGameStats.gameId})`.mapWith(Number),
    })
    .from(teamGameStats)
    .innerJoin(games, eq(teamGameStats.gameId, games.id))
    .where(
      and(
        eq(teamGameStats.teamId, teamId),
        seasonId === null ? undefined : eq(games.seasonId, seasonId)
      )
    );
  return {
    team,
    seasonStats,
    aggregateStats: aggregateStats ?? {
      totalYards: 0,
      passingYards: 0,
      rushingYards: 0,
      fieldGoalsMade: 0,
      fieldGoalsAttempted: 0,
      turnovers: 0,
      firstDowns: 0,
      thirdDownConversions: 0,
      thirdDownAttempts: 0,
      penalties: 0,
      penaltyYards: 0,
      gamesPlayed: 0,
    },
  };
}
