import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '5c1a0000-0000-4000-8000-000000000c01';
const CAREER = 'career-card-test';
const SEASON = 'season-card-test';

function insertCard(db: Database, id: string, finish = 'champion') {
  return db.execute(
    sql`insert into season_cards (id, user_id, career_id, season_id, username, year, wins, losses,
          ties, points_for, points_against, finish, city)
        values (${id}, ${OWNER}, ${CAREER}, ${SEASON}, 'mestre_do_blitz', 2026, 12, 4, 1, 410, 320,
          ${finish}, 'Orange County')`
  );
}

function asOwner<T>(db: Database, query: string): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claim.sub', ${OWNER}, true)`);
    await tx.execute(sql`set local role authenticated`);
    return (await tx.execute(sql.raw(query))) as T;
  });
}

describe('season card tables', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.execute(
      sql`insert into auth.users (id, email) values (${OWNER}, 'owner@example.test')`
    );
    await db.execute(
      sql`insert into careers (id, user_id, team_id) values (${CAREER}, ${OWNER}, 'team-lac')`
    );
    await db.execute(
      sql`insert into seasons (id, year, career_id, name)
          values (${SEASON}, 2026, ${CAREER}, '2026 Season')`
    );
  });

  it('keeps one card per career season', async () => {
    await insertCard(db, 'aaaaaaaaaaaaaaaaaaaaaa');

    await expectDatabaseError(
      insertCard(db, 'bbbbbbbbbbbbbbbbbbbbbb'),
      /season_cards_career_season_unique/
    );
  });

  it('refuses a finish outside the six results', async () => {
    await expectDatabaseError(
      insertCard(db, 'aaaaaaaaaaaaaaaaaaaaaa', 'lost'),
      /season_cards_finish_check/
    );
  });

  it('shows the data API no card and no creation, even to their owner', async () => {
    await insertCard(db, 'aaaaaaaaaaaaaaaaaaaaaa');
    await db.execute(sql`insert into season_card_creations (user_id) values (${OWNER})`);

    const cards = await asOwner<{ rows: unknown[] }>(db, 'select id from season_cards');
    const creations = await asOwner<{ rows: unknown[] }>(
      db,
      'select id from season_card_creations'
    );

    expect(cards.rows).toEqual([]);
    expect(creations.rows).toEqual([]);
  });

  it('lets the data API write no card and no creation', async () => {
    await expectDatabaseError(
      asOwner(
        db,
        `insert into season_cards (id, user_id, career_id, season_id, username, year, wins,
           losses, ties, points_for, points_against, finish, city)
         values ('aaaaaaaaaaaaaaaaaaaaaa', '${OWNER}', '${CAREER}', '${SEASON}', 'x', 2026, 0, 0,
           0, 0, 0, 'missed', 'Miami')`
      ),
      /row-level security|permission denied/
    );
    await expectDatabaseError(
      asOwner(db, `insert into season_card_creations (user_id) values ('${OWNER}')`),
      /row-level security|permission denied/
    );
  });
});
