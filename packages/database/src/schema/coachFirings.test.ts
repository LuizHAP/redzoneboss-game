import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const OWNER = '5c1a0000-0000-4000-8000-000000000f01';
const CAREER = 'career-firing-test';
const SEASON = 'season-firing-test';

interface Firing {
  id: string;
  team?: string;
  reason?: string;
  goal?: string;
  trust?: number;
}

function insertFiring(
  db: Database,
  { id, team = 'team-lac', reason = 'job_score', goal = 'contend', trust = 20 }: Firing
) {
  return db.execute(
    sql`insert into coach_firings (id, season_id, team_id, week, reason, wins, losses, ties, goal,
          owner, fans, locker_room, job_score)
        values (${id}, ${SEASON}, ${team}, 18, ${reason}, 3, 14, 0, ${goal}, ${trust}, 20, 20, 20)`
  );
}

describe('coach_firings', () => {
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

  it('keeps one firing per team and season', async () => {
    await insertFiring(db, { id: 'a' });

    await expectDatabaseError(insertFiring(db, { id: 'b' }), /coach_firings_season_team_unique/);
  });

  it('accepts a firing of another team in the same season', async () => {
    await insertFiring(db, { id: 'a' });

    await insertFiring(db, { id: 'b', team: 'team-kc' });

    const { rows } = (await db.execute(sql`select id from coach_firings`)) as unknown as {
      rows: unknown[];
    };
    expect(rows).toHaveLength(2);
  });

  it('refuses a reason or a goal outside the known values', async () => {
    await expectDatabaseError(
      insertFiring(db, { id: 'a', reason: 'losing_streak' }),
      /coach_firings_reason_check/
    );
    await expectDatabaseError(
      insertFiring(db, { id: 'b', goal: 'win_it_all' }),
      /coach_firings_goal_check/
    );
  });

  it('refuses a trust outside 0 to 100', async () => {
    await expectDatabaseError(
      insertFiring(db, { id: 'a', trust: 101 }),
      /coach_firings_trust_range_check/
    );
    await expectDatabaseError(
      insertFiring(db, { id: 'b', trust: -1 }),
      /coach_firings_trust_range_check/
    );
  });
});
