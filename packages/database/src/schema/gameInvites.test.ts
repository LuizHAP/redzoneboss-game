import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

const ACCOUNT = '5c1a0000-0000-4000-8000-000000000b01';

// Supabase Auth inserts the account connected as supabase_auth_admin, as it does on a sign-up.
async function signUpThroughAuth(db: Database, email: string, provider = 'email'): Promise<void> {
  await db.execute(sql.raw('set session authorization supabase_auth_admin'));
  try {
    await db.execute(
      sql`insert into auth.users (id, email, raw_app_meta_data)
          values (${ACCOUNT}, ${email}, ${JSON.stringify({ provider })}::jsonb)`
    );
  } finally {
    await db.execute(sql.raw('reset session authorization'));
  }
}

async function accounts(db: Database): Promise<number> {
  const result = await db.execute(sql`select count(*)::int as n from auth.users`);
  return (result as unknown as { rows: { n: number }[] }).rows[0]!.n;
}

describe('signing up while the game is closed', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createTestDatabase({ seed: false, referenceData: false });
    await db.execute(sql.raw('create role supabase_auth_admin'));
    await db.execute(sql.raw('grant usage on schema auth to supabase_auth_admin'));
    await db.execute(sql.raw('grant insert, select on auth.users to supabase_auth_admin'));
  });

  it('refuses an email with no invite', async () => {
    await expectDatabaseError(
      signUpThroughAuth(db, 'stranger@example.test'),
      /no invite to the game/
    );
    expect(await accounts(db)).toBe(0);
  });

  it('refuses an email with no invite that comes from a sign-in provider', async () => {
    await expectDatabaseError(
      signUpThroughAuth(db, 'stranger@gmail.test', 'google'),
      /no invite to the game/
    );
    expect(await accounts(db)).toBe(0);
  });

  it('takes an invited email that comes from a sign-in provider', async () => {
    await db.execute(sql`insert into public.game_invites (email) values ('coach@gmail.test')`);

    await signUpThroughAuth(db, 'coach@gmail.test', 'discord');

    expect(await accounts(db)).toBe(1);
  });

  it('takes an invited email, whatever its case', async () => {
    await db.execute(sql`insert into public.game_invites (email) values ('coach@example.test')`);

    await signUpThroughAuth(db, 'Coach@Example.test');

    expect(await accounts(db)).toBe(1);
  });

  it('refuses a revoked invite', async () => {
    await db.execute(
      sql`insert into public.game_invites (email, revoked_at) values ('coach@example.test', now())`
    );

    await expectDatabaseError(signUpThroughAuth(db, 'coach@example.test'), /no invite to the game/);
    expect(await accounts(db)).toBe(0);
  });

  it('takes anyone once the game is open to the public', async () => {
    await db.execute(sql`update public.feature_flags set enabled = true where key = 'game'`);

    await signUpThroughAuth(db, 'stranger@example.test');

    expect(await accounts(db)).toBe(1);
  });

  it('keeps invites in lowercase', async () => {
    await expectDatabaseError(
      db.execute(sql`insert into public.game_invites (email) values ('Coach@example.test')`),
      /game_invites_email_lowercase/
    );
  });
});
