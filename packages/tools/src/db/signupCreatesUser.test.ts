import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

// Supabase's sign-up inserts into auth.users; the on_auth_user_created trigger then creates the
// public.users row in the same transaction, so a username the table refuses fails the sign-up.
describe('signing up creates the users row', () => {
  let db: Database;

  const signUp = (
    id: string,
    email: string,
    metadata: Record<string, string> = {},
    appMetadata: Record<string, string> = { provider: 'email' }
  ) =>
    db.execute(
      sql`insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
          values (${id}, ${email}, ${JSON.stringify(metadata)}::jsonb,
                  ${JSON.stringify(appMetadata)}::jsonb)`
    );

  const usernameChosenOf = async (id: string) => {
    const result = await db.execute<{ username_chosen: boolean }>(
      sql`select username_chosen from public.users where id = ${id}`
    );
    return (result as unknown as { rows: { username_chosen: boolean }[] }).rows[0]?.username_chosen;
  };

  const usernameOf = async (id: string) => {
    const result = await db.execute<{ username: string }>(
      sql`select username from public.users where id = ${id}`
    );
    return (result as unknown as { rows: { username: string }[] }).rows[0]?.username;
  };

  beforeEach(async () => {
    db = await initTestDatabase({ seed: false });
  });

  it('turns an email with dots into a username the table accepts', async () => {
    await signUp('6f1c2b3a-0000-4000-8000-000000000011', 'luiz.henrique.pansarini@example.test');

    expect(await usernameOf('6f1c2b3a-0000-4000-8000-000000000011')).toBe('luiz_henrique_pansar');
  });

  it('gives a second account with the same name a suffix instead of failing', async () => {
    await signUp('6f1c2b3a-0000-4000-8000-000000000012', 'luiz.henrique.pansarini@example.test');
    await signUp('6f1c2b3a-0000-4000-8000-000000000013', 'luiz.henrique.pansarini@other.test');

    expect(await usernameOf('6f1c2b3a-0000-4000-8000-000000000013')).toMatch(
      /^luiz_henrique_[0-9a-f]{6}$/
    );
  });

  it('pads a name too short for the table', async () => {
    await signUp('6f1c2b3a-0000-4000-8000-000000000014', 'ab@example.test');

    expect(await usernameOf('6f1c2b3a-0000-4000-8000-000000000014')).toBe('user_ab');
  });

  it('cleans the username the sign-up form sends in the metadata', async () => {
    await signUp('6f1c2b3a-0000-4000-8000-000000000015', 'coach@example.test', {
      username: 'Coach-99',
    });

    expect(await usernameOf('6f1c2b3a-0000-4000-8000-000000000015')).toBe('Coach_99');
  });

  it('asks an account a sign-in provider created to choose its username', async () => {
    await signUp(
      '6f1c2b3a-0000-4000-8000-000000000016',
      'coach@gmail.test',
      {},
      {
        provider: 'google',
      }
    );

    expect(await usernameOf('6f1c2b3a-0000-4000-8000-000000000016')).toBe('coach');
    expect(await usernameChosenOf('6f1c2b3a-0000-4000-8000-000000000016')).toBe(false);
  });

  it('never asks an account made with email and password, or one with no provider recorded', async () => {
    await signUp('6f1c2b3a-0000-4000-8000-000000000017', 'email@example.test');
    await signUp('6f1c2b3a-0000-4000-8000-000000000018', 'bare@example.test', {}, {});

    expect(await usernameChosenOf('6f1c2b3a-0000-4000-8000-000000000017')).toBe(true);
    expect(await usernameChosenOf('6f1c2b3a-0000-4000-8000-000000000018')).toBe(true);
  });
});
