import { games, seasons, teams, teamStats } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { ScheduleGeneratorService } from './scheduleGeneratorService';
import type { ScheduleGeneratorOptions, ScheduleResult } from './types';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

export function createScheduleGenerator(db: Database): ScheduleGeneratorService {
  return new ScheduleGeneratorService(
    new DrizzleGameRepository(db),
    new DrizzleTeamRepository(db),
    new DrizzleSeasonRepository(db)
  );
}

// A season that already has games gets a second schedule on top; the warning names it.
async function warnAboutExistingGames(db: Database, seasonId: string): Promise<void> {
  const existing = await db
    .select({ week: games.week, homeTeamId: games.homeTeamId, awayTeamId: games.awayTeamId })
    .from(games)
    .where(eq(games.seasonId, seasonId));
  if (existing.length === 0) return;
  const matchups = new Set<string>();
  for (const game of existing) {
    const key = `${game.week}-${[game.homeTeamId, game.awayTeamId].sort().join('-')}`;
    if (matchups.has(key)) {
      console.error(
        `[ScheduleGenerator] Duplicate game: ${game.homeTeamId} vs ${game.awayTeamId} in week ${game.week}`
      );
    }
    matchups.add(key);
  }
  console.warn(
    `[ScheduleGenerator] Regenerating the schedule of season ${seasonId}, which has ${existing.length} games`
  );
}

export async function generateSeasonSchedule(
  db: Database,
  options: ScheduleGeneratorOptions
): Promise<ScheduleResult> {
  await warnAboutExistingGames(db, options.seasonId);
  const result = await createScheduleGenerator(db).generate(options);

  const [existingStats] = await db
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .where(eq(teamStats.seasonId, options.seasonId))
    .limit(1);
  if (existingStats === undefined) {
    const now = new Date().toISOString();
    const allTeams = await db.select({ id: teams.id }).from(teams);
    await db.insert(teamStats).values(
      allTeams.map((team) => ({
        teamId: team.id,
        seasonId: options.seasonId,
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        divisionRank: null,
        conferenceRank: null,
        createdAt: now,
        updatedAt: now,
      }))
    );
  }

  await db
    .update(seasons)
    .set({ status: 'regular', currentWeek: 1, updatedAt: new Date().toISOString() })
    .where(eq(seasons.id, options.seasonId));
  return result;
}
