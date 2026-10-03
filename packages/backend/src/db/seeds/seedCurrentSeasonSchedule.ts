import { eq } from 'drizzle-orm';

import { seasonsData } from './data/seasons';

import { getDatabase } from '@/db/connection';
import { games } from '@/db/schema/schema';
import { DrizzleGameRepository } from '@/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@/repositories/team/drizzleTeamRepository';
import { ScheduleGeneratorService } from '@/services/scheduleGenerator/scheduleGeneratorService';

// The seed marks the current season as already in progress, so the dashboard never offers
// "Start New Season"; without its schedule there is no game to play.
export async function seedCurrentSeasonSchedule(): Promise<number> {
  const db = getDatabase();
  if (!db) {
    throw new Error('Database not initialized');
  }

  const generator = new ScheduleGeneratorService(
    new DrizzleGameRepository(db),
    new DrizzleTeamRepository(db),
    new DrizzleSeasonRepository(db)
  );

  let gamesGenerated = 0;
  for (const season of seasonsData) {
    if (season.status === 'completed') continue;

    const existing = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.seasonId, season.id))
      .limit(1);
    if (existing.length > 0) continue;

    const result = await generator.generate({
      seasonId: season.id,
      ...(typeof season.startDate === 'string' && { startDate: season.startDate }),
    });
    gamesGenerated += result.gamesGenerated;
  }

  return gamesGenerated;
}
