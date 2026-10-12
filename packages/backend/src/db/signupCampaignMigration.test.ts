import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { initTestDatabase } from '@/tests/testDatabase';

async function rows<T>(query: ReturnType<typeof sql>): Promise<T[]> {
  const db = await initTestDatabase({ seed: false });
  return (db.execute(query) as unknown as Promise<{ rows: T[] }>).then((result) => result.rows);
}

describe('launch marketing migrations', () => {
  it('give sign-ups nullable campaign columns', async () => {
    const columns = await rows<{ column_name: string; is_nullable: string }>(sql`
      select column_name, is_nullable from information_schema.columns
      where table_name = 'newsletter_signups' and column_name like 'utm_%' order by column_name
    `);

    expect(columns).toEqual([
      { column_name: 'utm_campaign', is_nullable: 'YES' },
      { column_name: 'utm_content', is_nullable: 'YES' },
      { column_name: 'utm_medium', is_nullable: 'YES' },
    ]);
  });

  it('keep partner applications private, one per email', async () => {
    const db = await initTestDatabase({ seed: false });
    const read = async <T>(query: ReturnType<typeof sql>) =>
      ((await db.execute(query)) as unknown as { rows: T[] }).rows;

    const columns = await read<{ column_name: string }>(sql`
      select column_name from information_schema.columns
      where table_name = 'partner_applications' order by ordinal_position
    `);
    expect(columns.map((column) => column.column_name)).toEqual([
      'id',
      'name',
      'email',
      'profile_url',
      'platform',
      'audience',
      'message',
      'consented_at',
      'source',
      'ip_address',
      'user_agent',
      'created_at',
    ]);

    const policies = await read<{ cmd: string; roles: string[] }>(sql`
      select cmd, roles::text[] as roles from pg_policies
      where tablename = 'partner_applications' order by policyname
    `);
    expect(policies).toEqual([
      { cmd: 'INSERT', roles: ['anon'] },
      { cmd: 'INSERT', roles: ['service_role'] },
    ]);

    const application = sql`
      insert into partner_applications (name, email, profile_url, platform, audience, consented_at)
      values ('Ana', 'ana@example.test', 'https://x.com/ana', 'x', 'ate-1k', now())
    `;
    await db.execute(application);
    await expect(db.execute(application)).rejects.toThrow();
  });
});
