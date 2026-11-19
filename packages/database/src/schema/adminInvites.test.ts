import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const ADMIN = '5c1a0000-0000-4000-8000-000000000c01';

async function rowsAs(db: Database, role: string, table: string): Promise<number> {
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('request.jwt.claim.sub', ${ADMIN}, true)`);
    await tx.execute(sql.raw(`set local role ${role}`));
    return tx.execute(sql.raw(`select count(*)::int as n from public.${table}`));
  });
  return (result as unknown as { rows: { n: number }[] }).rows[0]!.n;
}

describe('the admin tables through the data API', () => {
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false, referenceData: false });
    await db.execute(
      sql`insert into auth.users (id, email) values (${ADMIN}, 'admin@example.test')`
    );
    await db.execute(sql`insert into public.admins (user_id) values (${ADMIN})`);
    await db.execute(sql`insert into public.game_invites (email) values ('coach@example.test')`);
    await db.execute(
      sql`insert into public.welcome_emails (invite_email) values ('coach@example.test')`
    );
  });

  it.each(['anon', 'authenticated'])('shows %s no admin and no welcome email', async (role) => {
    expect(await rowsAs(db, role, 'admins')).toBe(0);
    expect(await rowsAs(db, role, 'welcome_emails')).toBe(0);
  });

  it('keeps a welcome email to the states the email service reports', async () => {
    await expectDatabaseError(
      db.execute(
        sql`insert into public.welcome_emails (invite_email, status) values ('coach@example.test', 'opened')`
      ),
      /welcome_emails_status_check/
    );
  });
});
