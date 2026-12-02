import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createWorldRows } from './createWorldRows';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';

const USER = '5c1a0000-0000-4000-8000-000000000011';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
});

async function leagueId(): Promise<string> {
  const group = await groupForTest(db, { ownerId: USER });
  const id = crypto.randomUUID();
  await db.execute(
    sql`insert into leagues (id, group_id, time_zone) values (${id}, ${group.id}, 'UTC')`
  );
  return id;
}

async function expectWorld(careerId: string, seasonId: string) {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
  expect(season).toMatchObject({ careerId, status: 'regular', currentWeek: 1 });
  expect(
    (await db.select().from(games).where(eq(games.seasonId, seasonId))).length
  ).toBeGreaterThan(0);
  expect(await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId))).toHaveLength(
    32
  );
  expect(
    (await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, careerId))).length
  ).toBeGreaterThan(0);
}

describe('createWorldRows', () => {
  it("makes a user's career with its season, schedule, team stats and player copies", async () => {
    await createWorldRows(db, {
      careerId: 'career-a',
      seasonId: 'season-a',
      owner: { userId: USER, teamId: 'team-cin' },
    });

    const [career] = await db.select().from(careers).where(eq(careers.id, 'career-a'));
    expect(career).toMatchObject({ userId: USER, leagueId: null, teamId: 'team-cin' });
    await expectWorld('career-a', 'season-a');
  });

  it("makes a league's world with no user and no press question", async () => {
    const league = await leagueId();

    await createWorldRows(db, {
      careerId: 'world-a',
      seasonId: 'season-w',
      owner: { leagueId: league, teamId: 'team-cin' },
    });

    const [career] = await db.select().from(careers).where(eq(careers.id, 'world-a'));
    expect(career).toMatchObject({ userId: null, leagueId: league });
    await expectWorld('world-a', 'season-w');
    const press = (await db.execute(
      sql`select 1 from career_press_questions where career_id = 'world-a'`
    )) as { rows: unknown[] };
    expect(press.rows).toHaveLength(0);
  });
});
