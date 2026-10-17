import { users } from '@endzone/database/schema/schema';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createUser } from './userTeamController';

import type { Database } from '@/db/connection';
import { createMockContext } from '@/tests/helpers/helpers';
import { initTestDatabase } from '@/tests/testDatabase';

const SUPABASE_USER_ID = '6f1c2b3a-0000-4000-8000-000000000001';

describe('POST /api/users against the users table of the real project', () => {
  let db: Database;

  beforeEach(async () => {
    db = await initTestDatabase({ seed: false });
    await db.execute(
      sql`insert into auth.users (id, email) values (${SUPABASE_USER_ID}, 'luiz.henrique.pansarini@example.test')`
    );
  });

  it('stores a username the table accepts when the profile page sends the raw email name', async () => {
    const { req, res } = createMockContext({
      body: {
        id: SUPABASE_USER_ID,
        username: 'luiz.henrique.pansarini',
        email: 'luiz.henrique.pansarini@example.test',
      },
    });

    await createUser(req, res);

    expect((res._json as { success: boolean }).success).toBe(true);
    const stored = await db
      .select({ username: users.username })
      .from(users)
      .where(eq(users.id, SUPABASE_USER_ID));
    expect(stored).toEqual([{ username: 'luiz_henrique_pansar' }]);
  });

  it('refuses a user without the Supabase user id, which the table keys on', async () => {
    const { req, res } = createMockContext({
      body: { username: 'coach', email: 'coach@example.test' },
    });

    await expect(createUser(req, res)).rejects.toThrow('id must be the Supabase user id');
  });
});
