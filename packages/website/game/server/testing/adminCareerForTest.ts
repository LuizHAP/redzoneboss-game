import type { Database } from '@endzone/database/types';
import { careerWithEverythingForTest } from '@endzone/league/testing/careerWithEverythingForTest';
import { rowsForTest } from '@endzone/league/testing/rowsForTest';
import { sql } from 'drizzle-orm';

import { makeAdminForTest } from './adminForTest';
import { openServerTestDatabase } from './serverTestDatabase';
import { signUpForTest } from './signUpForTest';

export const CAREER_ADMIN = '7a1c2b3a-0000-4000-8000-0000000000a9';
export const SECOND_ADMIN = '7a1c2b3a-0000-4000-8000-0000000000aa';
export const CAREER_PLAYER = '7a1c2b3a-0000-4000-8000-0000000000ab';

// An admin, a second admin and a plain player, each with an ended career and an active one that
// have a row in every table a career owns.
export async function adminsWithCareersForTest(): Promise<Database> {
  const db = await openServerTestDatabase();
  for (const userId of [CAREER_ADMIN, SECOND_ADMIN, CAREER_PLAYER]) {
    await signUpForTest(db, userId);
  }
  await careerWithEverythingForTest(db, CAREER_ADMIN, 'team-gb');
  await careerWithEverythingForTest(db, SECOND_ADMIN, 'team-buf');
  await careerWithEverythingForTest(db, CAREER_PLAYER, 'team-cin');
  await makeAdminForTest(db, CAREER_ADMIN);
  await makeAdminForTest(db, SECOND_ADMIN);
  return db;
}

export async function careerRowsForTest(db: Database, userId: string) {
  const [row] = await rowsForTest<Record<string, unknown>>(
    db,
    sql`
    select
      (select jsonb_agg(c order by c.id) from careers c where c.user_id = ${userId}) as careers,
      (select jsonb_agg(s order by s.id) from seasons s
        join careers c on c.id = s.career_id where c.user_id = ${userId}) as seasons,
      (select jsonb_agg(p order by p.career_id, p.player_id) from career_players p
        join careers c on c.id = p.career_id where c.user_id = ${userId}) as roster,
      (select jsonb_agg(g order by g.id) from career_game_points g where g.user_id = ${userId}) as points`
  );
  return row;
}
