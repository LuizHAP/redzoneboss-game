import { and, count, eq } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { afterEach, beforeEach, describe, it, expect } from 'vitest';

import { seasonsData } from './data/seasons';
import { seedLocalFixtures } from './seeder';

import { closeDatabase, getDatabase } from '@/db/connection';
import { games, players, seasons, stadiums, teams, teamStats } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const currentSeason = seasonsData.find((season) => season.status !== 'completed')!;

function currentSeasonGames() {
  return getDatabase()!.select().from(games).where(eq(games.seasonId, currentSeason.id));
}

const rows = async (table: PgTable) =>
  (await getDatabase()!.select({ rows: count() }).from(table))[0]!.rows;

describe('seedLocalFixtures', () => {
  beforeEach(async () => {
    await initTestDatabase({ seed: false, referenceData: true });
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('adds the local season data and leaves the reference data to the migrations', async () => {
    const result = await seedLocalFixtures();

    expect(result.success).toBe(true);
    expect(await rows(seasons)).toBe(5);
    expect(await rows(teamStats)).toBe(160);
    expect(await rows(games)).toBe(256);
    const completed = seasonsData.filter((season) => season.status === 'completed');
    expect(completed).toHaveLength(4);
    expect(currentSeason).toMatchObject({ status: 'regular', currentWeek: 1 });
    expect([await rows(stadiums), await rows(teams), await rows(players)]).toEqual([32, 32, 1792]);
  });

  it('schedules a week 1 game for every team in the current season', async () => {
    const result = await seedLocalFixtures();

    expect(result.success).toBe(true);
    const weekOne = await getDatabase()!
      .select()
      .from(games)
      .where(and(eq(games.seasonId, currentSeason.id), eq(games.week, 1)));
    const teamsPlaying = new Set(weekOne.flatMap((game) => [game.homeTeamId, game.awayTeamId]));
    expect(teamsPlaying.size).toBe(32);
  });

  it('does not schedule the current season twice when seeding again', async () => {
    await seedLocalFixtures();
    const scheduled = (await currentSeasonGames()).length;

    const result = await seedLocalFixtures();

    expect(result.success).toBe(true);
    expect(await currentSeasonGames()).toHaveLength(scheduled);
  });

  it('reseeds from scratch once the current season has games', async () => {
    await seedLocalFixtures();

    const result = await seedLocalFixtures({ clearExisting: true });

    expect(result.errors).toEqual([]);
    expect(result.success).toBe(true);
  });
});
