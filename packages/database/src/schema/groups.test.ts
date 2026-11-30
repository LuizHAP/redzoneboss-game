import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '6a1a0000-0000-4000-8000-000000000d01';
const MEMBER = '6a1a0000-0000-4000-8000-000000000d02';
const GROUP = '6a1a0000-0000-4000-8000-0000000000a1';
const DENIED = /row-level security|permission denied/;

function insertGroup(db: Database, name: string, code: string, id?: string) {
  return db.execute(
    sql`insert into groups (id, name, code, owner_id)
        values (${id ?? crypto.randomUUID()}, ${name}, ${code}, ${OWNER})`
  );
}

function asRole<T>(db: Database, role: 'anon' | 'authenticated', query: string): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claim.sub', ${MEMBER}, true)`);
    await tx.execute(sql.raw(`set local role ${role}`));
    return (await tx.execute(sql.raw(query))) as T;
  });
}

describe('friend group tables', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.execute(
      sql`insert into auth.users (id, email)
          values (${OWNER}, 'owner@example.test'), (${MEMBER}, 'member@example.test')`
    );
  });

  async function seedGroup() {
    await insertGroup(db, 'Os Amigos', 'K7M4QX9P', GROUP);
    await db.execute(
      sql`insert into group_members (group_id, user_id)
          values (${GROUP}, ${OWNER}), (${GROUP}, ${MEMBER})`
    );
    await db.execute(sql`insert into group_join_attempts (user_id) values (${MEMBER})`);
  }

  it.each(['groups', 'group_members', 'group_join_attempts'])(
    'shows the data API no row of %s, even to a member',
    async (table) => {
      await seedGroup();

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
    ['groups', `insert into groups (name, code, owner_id) values ('Abc', 'K7M4QX9P', '${OWNER}')`],
    [
      'group_members',
      `insert into group_members (group_id, user_id) values ('${GROUP}', '${MEMBER}')`,
    ],
    ['group_join_attempts', `insert into group_join_attempts (user_id) values ('${MEMBER}')`],
  ])('lets the data API write no row of %s', async (_table, statement) => {
    await seedGroup();

    for (const role of ['anon', 'authenticated'] as const) {
      await expectDatabaseError(asRole(db, role, statement), DENIED);
    }
  });

  it.each([
    ['abc', 'groups_name_check', false],
    ['ab', 'groups_name_check', true],
    ['a'.repeat(30), 'groups_name_check', false],
    ['a'.repeat(31), 'groups_name_check', true],
    [' abc', 'groups_name_check', true],
    ['abc ', 'groups_name_check', true],
  ])('checks the name %j', async (name, constraint, refused) => {
    const insert = insertGroup(db, name, 'K7M4QX9P');

    if (refused) await expectDatabaseError(insert, new RegExp(constraint));
    else await expect(insert).resolves.toBeDefined();
  });

  it.each([
    'k7m4qx9p',
    'K7M4QX9',
    'K7M4QX9PA',
    'K7M4QX90',
    'K7M4QXOP',
    'K7M4QX91',
    'K7M4QXIP',
    'K7M4QXLP',
  ])('refuses the code %s', async (code) => {
    await expectDatabaseError(insertGroup(db, 'Os Amigos', code), /groups_code_check/);
  });

  it('keeps one group per code', async () => {
    await insertGroup(db, 'Os Amigos', 'K7M4QX9P');

    await expectDatabaseError(insertGroup(db, 'Outro', 'K7M4QX9P'), /groups_code_unique/);
  });

  it('keeps one membership per account and group', async () => {
    await seedGroup();

    await expectDatabaseError(
      db.execute(sql`insert into group_members (group_id, user_id) values (${GROUP}, ${MEMBER})`),
      /group_members_group_id_user_id_pk/
    );
  });

  it("deletes a group's members with it and keeps the attempts", async () => {
    await seedGroup();

    await db.execute(sql`delete from groups where id = ${GROUP}`);

    const members = (await db.execute(sql`select 1 from group_members`)) as { rows: unknown[] };
    const attempts = (await db.execute(sql`select 1 from group_join_attempts`)) as {
      rows: unknown[];
    };
    expect(members.rows).toHaveLength(0);
    expect(attempts.rows).toHaveLength(1);
  });

  it('holds only an id, an account and a time in an attempt', async () => {
    const columns = (await db.execute(
      sql`select column_name from information_schema.columns
          where table_name = 'group_join_attempts' order by column_name`
    )) as { rows: { column_name: string }[] };

    expect(columns.rows.map((row) => row.column_name)).toEqual(['attempted_at', 'id', 'user_id']);
  });
});
