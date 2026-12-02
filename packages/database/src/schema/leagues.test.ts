import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '6a1a0000-0000-4000-8000-000000000e01';
const MEMBER = '6a1a0000-0000-4000-8000-000000000e02';
const GROUP = '6a1a0000-0000-4000-8000-0000000000b1';
const LEAGUE = '6a1a0000-0000-4000-8000-0000000000c1';
const OTHER_GROUP = '6a1a0000-0000-4000-8000-0000000000b2';
const OTHER_LEAGUE = '6a1a0000-0000-4000-8000-0000000000c2';
const DENIED = /row-level security|permission denied/;

function asRole<T>(db: Database, role: 'anon' | 'authenticated', query: string): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claim.sub', ${MEMBER}, true)`);
    await tx.execute(sql.raw(`set local role ${role}`));
    return (await tx.execute(sql.raw(query))) as T;
  });
}

describe('friends league tables', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.execute(
      sql`insert into auth.users (id, email)
          values (${OWNER}, 'owner@example.test'), (${MEMBER}, 'member@example.test')`
    );
    await db.execute(
      sql`insert into groups (id, name, code, owner_id) values
          (${GROUP}, 'Os Amigos', 'K7M4QX9P', ${OWNER}),
          (${OTHER_GROUP}, 'Outros', 'K7M4QX9Q', ${OWNER})`
    );
    await db.execute(
      sql`insert into leagues (id, group_id, time_zone) values
          (${LEAGUE}, ${GROUP}, 'America/Sao_Paulo'),
          (${OTHER_LEAGUE}, ${OTHER_GROUP}, 'UTC')`
    );
  });

  const seat = (user: string, team: string, league = LEAGUE) =>
    db.execute(
      sql`insert into league_seats (league_id, user_id, team_id) values (${league}, ${user}, ${team})`
    );

  it.each(['leagues', 'league_seats', 'league_week_closes'])(
    'shows the data API no row of %s',
    async (table) => {
      await seat(OWNER, 'team-lac');
      await db.execute(
        sql`insert into league_week_closes (league_id, week, via) values (${LEAGUE}, 1, 'deadline')`
      );

      for (const role of ['anon', 'authenticated'] as const) {
        const read = await asRole<{ rows: unknown[] }>(db, role, `select * from ${table}`).catch(
          (error: Error) => error
        );
        if (read instanceof Error) {
          expect(`${read.message} ${String(read.cause)}`).toMatch(DENIED);
        } else {
          expect(read.rows).toEqual([]);
        }
      }
    }
  );

  it.each([
    ['leagues', `insert into leagues (group_id, time_zone) values ('${GROUP}', 'UTC')`],
    [
      'league_seats',
      `insert into league_seats (league_id, user_id, team_id) values ('${LEAGUE}', '${MEMBER}', 'team-lac')`,
    ],
    [
      'league_week_closes',
      `insert into league_week_closes (league_id, week, via) values ('${LEAGUE}', 2, 'owner')`,
    ],
  ])('lets the data API write no row of %s', async (_table, statement) => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expectDatabaseError(asRole(db, role, statement), DENIED);
    }
  });

  it('refuses a second human on one club', async () => {
    await seat(OWNER, 'team-lac');

    await expectDatabaseError(seat(MEMBER, 'team-lac'), /league_seats_club_unique/);
  });

  it('refuses a second seat for one account', async () => {
    await seat(OWNER, 'team-lac');

    await expectDatabaseError(seat(OWNER, 'team-kc', OTHER_LEAGUE), /league_seats_one_per_account/);
  });

  it('refuses a second close of one league and week', async () => {
    const close = () =>
      db.execute(
        sql`insert into league_week_closes (league_id, week, via) values (${LEAGUE}, 3, 'deadline')`
      );
    await close();

    await expectDatabaseError(close(), /league_week_closes_week_unique/);
  });

  it('refuses a status or deadline outside the checks', async () => {
    await expectDatabaseError(
      db.execute(sql`update leagues set status = 'paused' where id = ${LEAGUE}`),
      /leagues_status_check/
    );
    await expectDatabaseError(
      db.execute(sql`update leagues set deadline_minutes = 1440 where id = ${LEAGUE}`),
      /leagues_deadline_check/
    );
    await expectDatabaseError(
      db.execute(sql`update leagues set deadline_minutes = -1 where id = ${LEAGUE}`),
      /leagues_deadline_check/
    );
  });

  describe('careers owned by a league', () => {
    it('accepts a world with a league and no user', async () => {
      await expect(
        db.execute(
          sql`insert into careers (id, league_id, team_id) values ('world-1', ${LEAGUE}, 'team-lac')`
        )
      ).resolves.toBeDefined();
    });

    it('refuses a row with both owners or with neither', async () => {
      await expectDatabaseError(
        db.execute(
          sql`insert into careers (id, user_id, league_id, team_id)
              values ('both', ${OWNER}, ${LEAGUE}, 'team-lac')`
        ),
        /careers_world_owner_check/
      );
      await expectDatabaseError(
        db.execute(sql`insert into careers (id, team_id) values ('none', 'team-lac')`),
        /careers_world_owner_check/
      );
    });

    it('refuses a second world for one league', async () => {
      await db.execute(
        sql`insert into careers (id, league_id, team_id) values ('world-1', ${LEAGUE}, 'team-lac')`
      );

      await expectDatabaseError(
        db.execute(
          sql`insert into careers (id, league_id, team_id) values ('world-2', ${LEAGUE}, 'team-kc')`
        ),
        /careers_league_id_unique/
      );
    });
  });
});
