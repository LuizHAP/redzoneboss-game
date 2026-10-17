import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { SUPABASE_PLATFORM_STUBS } from '@endzone/database/testing/supabasePlatformStubs';
import { afterEach, describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);
const REMOTE_SCHEMA = '20261007210000_remote_schema.sql';

const CATALOG = `
  select 'constraint' as kind, conrelid::regclass::text || '.' || conname as name,
    pg_get_constraintdef(oid) as definition
  from pg_constraint where connamespace = 'public'::regnamespace
  union all
  select 'index', indexrelid::regclass::text, pg_get_indexdef(indexrelid)
  from pg_index where indrelid::regclass::text not like 'pg_%'
  union all
  select 'policy', tablename || '.' || policyname, coalesce(qual, '') || coalesce(with_check, '')
  from pg_policies where schemaname = 'public'
  union all
  select 'function', oid::regprocedure::text, md5(pg_get_functiondef(oid))
  from pg_proc where pronamespace = 'public'::regnamespace
  union all
  select 'trigger', tgrelid::regclass::text || '.' || tgname, pg_get_triggerdef(oid)
  from pg_trigger where not tgisinternal
  order by kind, name
`;

describe('the real project schema migration', () => {
  let client: PGlite | undefined;

  afterEach(async () => {
    await client?.close();
  });

  it('changes nothing on a database that already has it, as the real project does', async () => {
    client = new PGlite();
    await client.exec(SUPABASE_PLATFORM_STUBS);
    // Later migrations may replace what this one defines; the real project never runs it again.
    const names = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((name) => name.endsWith('.sql') && name <= REMOTE_SCHEMA)
      .sort();
    for (const name of names) {
      await client.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
    }
    const before = (await client.query(CATALOG)).rows;

    await client.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, REMOTE_SCHEMA), 'utf8'));

    expect((await client.query(CATALOG)).rows).toEqual(before);
    expect(before.length).toBeGreaterThan(0);
  });
});
