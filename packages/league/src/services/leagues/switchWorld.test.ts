import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeLeagueWeek } from './closeLeagueWeek';
import { releaseLeagueSeat } from './releaseLeagueSeat';
import { switchWorld } from './switchWorld';
import { selectSeatOf } from '../../repositories/leagues/leagueSeatRows';
import { accountForTest } from '../../testing/accountForTest';
import {
  completeWeeksForTest,
  leagueDepsForTest,
  startedLeagueForTest,
} from '../../testing/leagueForTest';
import { rowsForTest } from '../../testing/rowsForTest';
import { startCareer } from '../career/startCareer';

const A = '5c1a0000-0000-4000-8000-000000002aa1';
const B = '5c1a0000-0000-4000-8000-000000002aa2';

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [A, B]) await accountForTest(db, id);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
  });
});

const solo = async (userId: string) => {
  const rows = await rowsForTest(
    db,
    sql`select (select jsonb_agg(c order by c.id) from careers c where c.user_id = ${userId}) as careers,
               (select jsonb_agg(s order by s.id) from seasons s join careers c on c.id = s.career_id where c.user_id = ${userId}) as seasons,
               (select jsonb_agg(p order by p.player_id) from career_players p join careers c on c.id = p.career_id where c.user_id = ${userId}) as roster`
  );
  return rows[0];
};

describe('switchWorld', () => {
  it('flips only the playing flag, both ways', async () => {
    await startCareer(db, A, 'team-sf');

    expect(await switchWorld(db, { userId: A, world: 'solo' })).toEqual({
      status: 'switched',
      world: 'solo',
    });
    expect((await selectSeatOf(db, A))?.playing).toBe(false);
    expect(await switchWorld(db, { userId: A, world: 'league' })).toEqual({
      status: 'switched',
      world: 'league',
    });
    expect((await selectSeatOf(db, A))?.playing).toBe(true);
  });

  it('answers no_solo_career for solo without one, and not_found for a non-member', async () => {
    expect(await switchWorld(db, { userId: A, world: 'solo' })).toEqual({
      status: 'refused',
      reason: 'no_solo_career',
    });
    expect((await selectSeatOf(db, A))?.playing).toBe(true);
    expect(
      await switchWorld(db, { userId: '5c1a0000-0000-4000-8000-00000000ffff', world: 'solo' })
    ).toEqual({ status: 'refused', reason: 'not_found' });
  });

  it("leaves the solo career's season, week, roster and rows identical through the league", async () => {
    await startCareer(db, A, 'team-sf');
    const before = await solo(A);

    await switchWorld(db, { userId: A, world: 'solo' });
    await switchWorld(db, { userId: A, world: 'league' });
    await completeWeeksForTest(db, world.seasonId);
    await db.execute(
      sql`update league_seats set ready_week = 1 where league_id = ${world.leagueId}`
    );
    await closeLeagueWeek(
      db,
      { leagueId: world.leagueId, via: 'all_ready' },
      leagueDepsForTest(db)
    );
    await db.transaction((tx) => releaseLeagueSeat(tx, { groupId: world.groupId, userId: A }));

    expect(await solo(A)).toEqual(before);
    expect((await db.select().from(careers).where(eq(careers.userId, A))).length).toBe(1);
    expect(
      (await db.select().from(seasons).where(eq(seasons.careerId, world.careerId))).length
    ).toBe(1);
  });
});
