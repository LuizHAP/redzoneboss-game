import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { CareerAlreadyActiveError } from './careerAlreadyActiveError';
import { startCareer } from './startCareer';
import { accountForTest } from '../../testing/accountForTest';

const USER = '5c1a0000-0000-4000-8000-000000000001';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
});

async function baseSeasonId(): Promise<string> {
  const [base] = await db.select().from(seasons).where(isNull(seasons.careerId));
  return base!.id;
}

describe('startCareer', () => {
  it("gives the career its own copy of the base season's schedule, with no results", async () => {
    const baseId = await baseSeasonId();
    const [baseGame] = await db.select().from(games).where(eq(games.seasonId, baseId)).limit(1);
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 31, awayScore: 7 })
      .where(eq(games.id, baseGame!.id));

    const career = await startCareer(db, USER, 'team-cin');

    const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
    expect(season).toMatchObject({
      careerId: career.id,
      year: 2026,
      status: 'regular',
      currentWeek: 1,
    });
    const own = await db.select().from(games).where(eq(games.seasonId, career.seasonId));
    const base = await db.select().from(games).where(eq(games.seasonId, baseId));
    expect(own).toHaveLength(base.length);
    expect(own.every((game) => game.status === 'scheduled' && game.homeScore === 0)).toBe(true);
    expect(own.some((game) => base.some((other) => other.id === game.id))).toBe(false);
    const matchup = own.find(
      (game) =>
        game.week === baseGame!.week &&
        game.homeTeamId === baseGame!.homeTeamId &&
        game.awayTeamId === baseGame!.awayTeamId
    );
    expect(matchup).toMatchObject({
      stadiumId: baseGame!.stadiumId,
      scheduledDate: baseGame!.scheduledDate,
    });
  });

  it('starts every team at 0-0 and copies every player onto the career roster', async () => {
    const career = await startCareer(db, USER, 'team-cin');

    const records = await db
      .select()
      .from(teamStats)
      .where(eq(teamStats.seasonId, career.seasonId));
    expect(records).toHaveLength(32);
    expect(records.every((row) => row.wins === 0 && row.losses === 0)).toBe(true);

    const [player] = await db.select().from(players).limit(1);
    const roster = await db
      .select()
      .from(careerPlayers)
      .where(eq(careerPlayers.careerId, career.id));
    expect(roster).toHaveLength((await db.select({ id: players.id }).from(players)).length);
    expect(roster.find((row) => row.playerId === player!.id)).toMatchObject({
      teamId: player!.teamId,
      status: player!.status,
      salary: player!.salary,
      contractYears: player!.contractYears,
    });
  });

  it('refuses a second active career and leaves nothing behind', async () => {
    await startCareer(db, USER, 'team-cin');
    const seasonsBefore = (await db.select().from(seasons)).length;

    await expect(startCareer(db, USER, 'team-buf')).rejects.toThrow(CareerAlreadyActiveError);

    expect(await db.select().from(careers).where(eq(careers.userId, USER))).toHaveLength(1);
    expect(await db.select().from(seasons)).toHaveLength(seasonsBefore);
  });

  it('starts a career in under 3 seconds', async () => {
    const started = performance.now();
    const career = await startCareer(db, USER, 'team-cin');
    expect(performance.now() - started).toBeLessThan(3000);
    const [season] = await db
      .select()
      .from(seasons)
      .where(and(eq(seasons.id, career.seasonId), eq(seasons.careerId, career.id)));
    expect(season).toBeDefined();
  });
});
