import { careers } from '@endzone/database/schema/careers';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readHumanTeams } from './readHumanTeams';
import { accountForTest } from '../../testing/accountForTest';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-0000000004a1';
const MEMBER = '5c1a0000-0000-4000-8000-0000000004a2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
  await accountForTest(db, MEMBER);
});

describe('readHumanTeams', () => {
  it('is empty for a solo career', async () => {
    const solo = await careerSeasonForTest(db, 'team-gb');

    expect(await readHumanTeams(db, solo.seasonId)).toEqual([]);
  });

  it('is empty for a lobby, which has no season', async () => {
    await leagueForTest(db, { ownerId: OWNER, seats: [{ userId: OWNER, teamId: 'team-gb' }] });

    expect(await readHumanTeams(db, 'no-such-season')).toEqual([]);
  });

  it("lists the seat clubs of a league's world", async () => {
    const { leagueId } = await leagueForTest(db, {
      ownerId: OWNER,
      seats: [
        { userId: OWNER, teamId: 'team-kc' },
        { userId: MEMBER, teamId: 'team-gb' },
      ],
    });
    const world = await careerSeasonForTest(db, 'team-kc');
    await db.execute(
      sql`update careers set user_id = null, league_id = ${leagueId} where id = ${world.id}`
    );

    expect(await readHumanTeams(db, world.seasonId)).toEqual(['team-gb', 'team-kc']);
    expect((await db.select().from(careers).where(eq(careers.id, world.id)))[0]?.userId).toBeNull();
  });
});
