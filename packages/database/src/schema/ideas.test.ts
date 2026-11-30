import { IDEA_MODERATIONS, IDEA_STATUSES } from '@endzone/shared/constants/ideas';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const AUTHOR = '5c1a0000-0000-4000-8000-000000000d01';
const VOTER = '5c1a0000-0000-4000-8000-000000000d02';
const IDEA = '5c1a0000-0000-4000-8000-0000000000e1';
const DENIED = /row-level security|permission denied/;

interface IdeaFields {
  title?: string;
  description?: string;
  moderation?: string;
  status?: string;
  declineReason?: string | null;
  reviewedBy?: string | null;
}

function insertIdea(db: Database, fields: IdeaFields = {}) {
  const {
    title = 'Replay das jogadas',
    description = 'Ver o replay de cada jogada depois do jogo.',
    moderation = 'approved',
    status = 'voting',
    declineReason = null,
    reviewedBy = moderation === 'pending' ? null : AUTHOR,
  } = fields;
  const reviewedAt = reviewedBy === null ? null : new Date().toISOString();
  return db.execute(
    sql`insert into ideas (id, user_id, title, description, moderation, status, decline_reason,
          reviewed_by, reviewed_at)
        values (${IDEA}, ${AUTHOR}, ${title}, ${description}, ${moderation}, ${status},
          ${declineReason}, ${reviewedBy}, ${reviewedAt})`
  );
}

function asRole<T>(db: Database, role: 'anon' | 'authenticated', query: string): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claim.sub', ${AUTHOR}, true)`);
    await tx.execute(sql.raw(`set local role ${role}`));
    return (await tx.execute(sql.raw(query))) as T;
  });
}

describe('ideas tables', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    for (const id of [AUTHOR, VOTER]) {
      await db.execute(
        sql`insert into auth.users (id, email) values (${id}, ${`${id}@example.test`})`
      );
    }
  });

  describe.each(['anon', 'authenticated'] as const)('as %s', (role) => {
    beforeEach(async () => {
      await insertIdea(db);
      await db.execute(sql`insert into idea_votes (idea_id, user_id) values (${IDEA}, ${VOTER})`);
    });

    it('reads no idea and no vote', async () => {
      for (const table of ['ideas', 'idea_votes']) {
        try {
          const read = await asRole<{ rows: unknown[] }>(db, role, `select * from ${table}`);
          expect(read.rows).toEqual([]);
        } catch (error) {
          expect((error as Error).cause).toBeInstanceOf(Error);
          expect(((error as Error).cause as Error).message).toMatch(DENIED);
        }
      }
    });

    it('writes nothing', async () => {
      const writes = [
        `insert into ideas (user_id, title, description) values ('${AUTHOR}', 'Um título', 'Uma descrição longa')`,
        `update ideas set moderation = 'declined'`,
        `delete from ideas`,
        `insert into idea_votes (idea_id, user_id) values ('${IDEA}', '${AUTHOR}')`,
        `update idea_votes set user_id = '${AUTHOR}'`,
        `delete from idea_votes`,
      ];
      for (const write of writes) {
        const error = await asRole(db, role, write).then(
          () => null,
          (rejection: unknown) => rejection as Error
        );
        // An update or a delete under row-level security touches no row and raises nothing.
        if (error !== null) {
          expect((error.cause as Error).message, write).toMatch(DENIED);
        }
      }
      const ideasLeft = await db.execute(
        sql`select count(*)::int as n, min(moderation) as moderation from ideas`
      );
      expect(
        (ideasLeft as unknown as { rows: { n: number; moderation: string }[] }).rows[0]
      ).toEqual({
        n: 1,
        moderation: 'approved',
      });
      const votes = await db.execute(sql`select count(*)::int as n from idea_votes`);
      expect((votes as unknown as { rows: { n: number }[] }).rows[0]!.n).toBe(1);
    });
  });

  it('keeps one vote per account per idea', async () => {
    await insertIdea(db);
    await db.execute(sql`insert into idea_votes (idea_id, user_id) values (${IDEA}, ${VOTER})`);

    await expectDatabaseError(
      db.execute(sql`insert into idea_votes (idea_id, user_id) values (${IDEA}, ${VOTER})`),
      /duplicate key value violates unique constraint/
    );
  });

  it('refuses a title that is too short, too long or untrimmed', async () => {
    await expectDatabaseError(insertIdea(db, { title: 'ab' }), /ideas_title_check/);
    await expectDatabaseError(insertIdea(db, { title: 'a'.repeat(81) }), /ideas_title_check/);
    await expectDatabaseError(insertIdea(db, { title: ' abc ' }), /ideas_title_check/);
  });

  it('refuses a description of 9 or 501 characters', async () => {
    await expectDatabaseError(
      insertIdea(db, { description: 'a'.repeat(9) }),
      /ideas_description_check/
    );
    await expectDatabaseError(
      insertIdea(db, { description: 'a'.repeat(501) }),
      /ideas_description_check/
    );
  });

  it('keeps a decline reason exactly while the idea is declined', async () => {
    await expectDatabaseError(
      insertIdea(db, { moderation: 'declined' }),
      /ideas_decline_reason_check/
    );
    await expectDatabaseError(
      insertIdea(db, { moderation: 'approved', declineReason: 'não' }),
      /ideas_decline_reason_check/
    );
    await expectDatabaseError(
      insertIdea(db, { moderation: 'declined', declineReason: 'a'.repeat(201) }),
      /ideas_decline_reason_check/
    );
  });

  it('refuses an approved idea with no reviewer', async () => {
    await expectDatabaseError(
      insertIdea(db, { moderation: 'approved', reviewedBy: null }),
      /ideas_review_check/
    );
  });

  it('refuses an unknown moderation or status', async () => {
    await expectDatabaseError(insertIdea(db, { moderation: 'hidden' }), /ideas_moderation_check/);
    await expectDatabaseError(insertIdea(db, { status: 'later' }), /ideas_status_check/);
  });

  it('declares the shared lists as its two enumerations', async () => {
    const read = (await db.execute(
      sql`select conname, pg_get_constraintdef(oid) as def from pg_constraint
          where conname in ('ideas_moderation_check', 'ideas_status_check')`
    )) as unknown as { rows: { conname: string; def: string }[] };
    const listed = (name: string) =>
      [...read.rows.find((row) => row.conname === name)!.def.matchAll(/'([a-z_]+)'::text/g)]
        .map((match) => match[1])
        .sort();

    expect(listed('ideas_moderation_check')).toEqual([...IDEA_MODERATIONS].sort());
    expect(listed('ideas_status_check')).toEqual([...IDEA_STATUSES].sort());
  });

  it('deletes the votes with their idea', async () => {
    await insertIdea(db);
    await db.execute(sql`insert into idea_votes (idea_id, user_id) values (${IDEA}, ${VOTER})`);

    await db.execute(sql`delete from ideas where id = ${IDEA}`);

    const votes = (await db.execute(sql`select count(*)::int as n from idea_votes`)) as unknown as {
      rows: { n: number }[];
    };
    expect(votes.rows[0]!.n).toBe(0);
  });
});
