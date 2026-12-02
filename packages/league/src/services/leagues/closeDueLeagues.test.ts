import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeDueLeagues } from './closeDueLeagues';
import { accountForTest } from '../../testing/accountForTest';
import {
  completeWeeksForTest,
  leagueDepsForTest,
  startedLeagueForTest,
} from '../../testing/leagueForTest';

const NOW = new Date('2026-12-05T12:00:00Z');
const TEAMS = ['team-gb', 'team-kc', 'team-sf', 'team-dal', 'team-buf', 'team-mia'];

let db: Database;
let leagueIds: string[];
let seasonIds: string[];

async function weekOf(index: number) {
  const [row] = await db.select().from(seasons).where(eq(seasons.id, seasonIds[index]!));
  return row!.currentWeek;
}

beforeEach(async () => {
  db = await createTestDatabase();
  leagueIds = [];
  seasonIds = [];
  for (const [index, teamId] of TEAMS.entries()) {
    const owner = `5c1a0000-0000-4000-8000-0000000010${String(index).padStart(2, '0')}`;
    await accountForTest(db, owner);
    const world = await startedLeagueForTest(db, {
      ownerId: owner,
      name: `Liga ${index}`,
      seats: [{ userId: owner, teamId }],
      now: new Date('2026-12-01T12:00:00Z'),
    });
    await completeWeeksForTest(db, world.seasonId);
    leagueIds.push(world.leagueId);
    seasonIds.push(world.seasonId);
  }
});

const setDeadline = (index: number, at: string) =>
  db.execute(sql`update leagues set deadline_at = ${at} where id = ${leagueIds[index]!}`);

describe('closeDueLeagues', () => {
  it('closes at most the batch, oldest first, and counts what is left pending', async () => {
    for (const [index, at] of [
      '2026-12-04T10:00:00Z',
      '2026-12-04T09:00:00Z',
      '2026-12-04T08:00:00Z',
      '2026-12-04T07:00:00Z',
      '2026-12-04T06:00:00Z',
    ].entries()) {
      await setDeadline(index, at);
    }
    await setDeadline(5, '2026-12-09T10:00:00Z');

    const result = await closeDueLeagues(db, NOW, leagueDepsForTest(db));

    expect(result).toMatchObject({ closed: 3, pending: 2 });
    expect(result.leagues.map((entry) => entry.leagueId)).toEqual([
      leagueIds[4],
      leagueIds[3],
      leagueIds[2],
    ]);
    expect([await weekOf(4), await weekOf(3), await weekOf(2)]).toEqual([2, 2, 2]);
    expect([await weekOf(0), await weekOf(1), await weekOf(5)]).toEqual([1, 1, 1]);
  });

  it('leaves a league that is not due alone and skips one with no seats', async () => {
    for (const index of [0, 2, 3, 4, 5]) await setDeadline(index, '2026-12-09T10:00:00Z');
    await setDeadline(1, '2026-12-04T10:00:00Z');
    await db.execute(sql`delete from league_seats where league_id = ${leagueIds[1]!}`);

    expect(await closeDueLeagues(db, NOW, leagueDepsForTest(db))).toMatchObject({
      closed: 0,
      pending: 0,
    });
    expect([await weekOf(0), await weekOf(1)]).toEqual([1, 1]);
  });
});
