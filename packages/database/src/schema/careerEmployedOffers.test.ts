import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '5c1a0000-0000-4000-8000-000000000f02';
const CAREER = 'career-offer-test';
const SEASON = 'season-offer-test';

function insertOffer(db: Database, id: string, status?: string) {
  const statusColumn = status === undefined ? sql`` : sql`, status`;
  const statusValue = status === undefined ? sql`` : sql`, ${status}`;
  return db.execute(
    sql`insert into career_employed_offers (id, career_id, season_id, team_id, strength_rank,
          own_strength_rank, wins, losses, ties, goal, job_score${statusColumn})
        values (${id}, ${CAREER}, ${SEASON}, 'team-kc', 4, 12, 3, 14, 0, 'contend', 62${statusValue})`
  );
}

describe('career_employed_offers', () => {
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

  it('keeps one offer per career and season', async () => {
    await insertOffer(db, 'a');

    await expectDatabaseError(insertOffer(db, 'b'), /career_employed_offers_career_season_unique/);
  });

  it('refuses a status outside the four', async () => {
    await expectDatabaseError(insertOffer(db, 'a', 'maybe'), /career_employed_offers_status_check/);
  });

  it('starts waiting and unanswered', async () => {
    await insertOffer(db, 'a');

    const { rows } = (await db.execute(
      sql`select status, answered_at, moved_at from career_employed_offers`
    )) as unknown as { rows: unknown[] };
    expect(rows[0]).toEqual({ status: 'waiting', answered_at: null, moved_at: null });
  });
});
