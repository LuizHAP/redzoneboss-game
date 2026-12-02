import { admins } from '@endzone/database/schema/admins';
import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { careers } from '@endzone/database/schema/careers';
import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { readGroupPointBuckets } from './groupPointBuckets';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { pointsForTest } from '../../testing/groupForTest';
import { readPointBuckets } from '../ranking/rankingRows';

const THIS_WEEK = '2026-11-10T10:00:00.000Z';
const EARLIER_WEEK = '2026-11-03T10:00:00.000Z';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function coach(teamId: string, points: number, recordedAt = THIS_WEEK) {
  const career = await careerSeasonForTest(db, teamId);
  await pointsForTest(db, career, { points, recordedAt });
  const [row] = await db.select().from(careers).where(eq(careers.id, career.id));
  return { ...career, userId: row!.userId! };
}

describe('readGroupPointBuckets', () => {
  it('reads a visible member as the public ranking does', async () => {
    const ann = await coach('team-gb', 12);

    const group = await readGroupPointBuckets(db, [ann.userId]);

    expect(group).toEqual(await readPointBuckets(db));
    expect(group).toHaveLength(1);
  });

  it('still reads a member who left the public ranking', async () => {
    const ann = await coach('team-gb', 12);
    await db.update(users).set({ showInRanking: false }).where(eq(users.id, ann.userId));

    expect(await readPointBuckets(db)).toEqual([]);
    expect(await readGroupPointBuckets(db, [ann.userId])).toMatchObject([{ points: 12 }]);
  });

  it('does not read an admin member', async () => {
    const ann = await coach('team-gb', 12);
    await db.insert(admins).values({ userId: ann.userId });

    expect(await readGroupPointBuckets(db, [ann.userId])).toEqual([]);
  });

  it('does not read the points of an account that was not asked for', async () => {
    const ann = await coach('team-gb', 12);
    await coach('team-kc', 30);

    const buckets = await readGroupPointBuckets(db, [ann.userId]);

    expect(buckets.map((bucket) => bucket.userId)).toEqual([ann.userId]);
  });

  it('sums a week of one season into one bucket and keeps seasons and weeks apart', async () => {
    const ann = await coach('team-gb', 10);
    await pointsForTest(db, ann, { points: 3, recordedAt: THIS_WEEK });
    await pointsForTest(db, ann, { points: 5, recordedAt: EARLIER_WEEK });
    await db.execute(
      sql`insert into seasons (id, year, career_id, name) values ('other-season', 2027, ${ann.id}, '2027')`
    );
    await pointsForTest(db, ann, { points: 7, recordedAt: THIS_WEEK });
    await db
      .update(careerGamePoints)
      .set({ seasonId: 'other-season' })
      .where(eq(careerGamePoints.points, 7));

    const buckets = await readGroupPointBuckets(db, [ann.userId]);

    expect(
      buckets.map(({ seasonId, weekStart, points }) => ({ seasonId, weekStart, points }))
    ).toEqual(
      expect.arrayContaining([
        { seasonId: ann.seasonId, weekStart: '2026-11-09T00:00:00.000Z', points: 13 },
        { seasonId: ann.seasonId, weekStart: '2026-11-02T00:00:00.000Z', points: 5 },
        { seasonId: 'other-season', weekStart: '2026-11-09T00:00:00.000Z', points: 7 },
      ])
    );
    expect(buckets).toHaveLength(3);
  });

  it('reads nothing for no members', async () => {
    await coach('team-gb', 12);

    expect(await readGroupPointBuckets(db, [])).toEqual([]);
  });
});
