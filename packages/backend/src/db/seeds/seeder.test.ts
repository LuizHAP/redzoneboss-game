import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, it, expect } from 'vitest';

import { seasonsData } from './data/seasons';
import { seedAll } from './seeder';

import { closeDatabase, getDatabase, initDatabase } from '@/db/connection';
import { runMigrations } from '@/db/migrations/migrate';
import { games } from '@/db/schema/schema';

const currentSeason = seasonsData.find((season) => season.status !== 'completed')!;

function currentSeasonGames() {
  return getDatabase()!.select().from(games).where(eq(games.seasonId, currentSeason.id));
}

describe('seedAll', () => {
  beforeEach(async () => {
    closeDatabase();
    initDatabase({ inMemory: true });
    await runMigrations();
  });

  afterEach(() => {
    closeDatabase();
  });

  it('schedules a week 1 game for every team in the current season', async () => {
    const result = await seedAll();

    expect(result.success).toBe(true);
    const weekOne = await getDatabase()!
      .select()
      .from(games)
      .where(and(eq(games.seasonId, currentSeason.id), eq(games.week, 1)));
    const teamsPlaying = new Set(weekOne.flatMap((game) => [game.homeTeamId, game.awayTeamId]));
    expect(teamsPlaying.size).toBe(32);
  });

  it('does not schedule the current season twice when seeding again', async () => {
    await seedAll();
    const scheduled = (await currentSeasonGames()).length;

    const result = await seedAll();

    expect(result.success).toBe(true);
    expect(await currentSeasonGames()).toHaveLength(scheduled);
  });

  it('reseeds from scratch once the current season has games', async () => {
    await seedAll();

    const result = await seedAll({ clearExisting: true });

    expect(result.errors).toEqual([]);
    expect(result.success).toBe(true);
  });
});
