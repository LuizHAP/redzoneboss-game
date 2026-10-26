import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SUPABASE_PLATFORM_STUBS } from '../testing/supabasePlatformStubs';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);
const MIGRATION = '20261026180058_prospect_status_source.sql';
const ADMIN = '5c1a0000-0000-4000-8000-000000000d01';

function migrationsBefore(name: string): string[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql') && file < name)
    .sort()
    .map((file) => fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
}

const sourceOf = async (db: PGlite, handle: string, status: string) =>
  (
    await db.query<{ source: string }>(
      `select c.source from partner_prospect_status_changes c
       join partner_prospects p on p.id = c.prospect_id
       where p.handle = $1 and c.status = $2`,
      [handle, status]
    )
  ).rows[0]?.source;

describe('the prospect status source migration on a pipeline with history', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SUPABASE_PLATFORM_STUBS);
    for (const migration of migrationsBefore(MIGRATION)) await db.exec(migration);

    // A prospect from a bot round, one pasted by an admin, and an admin's change on the first.
    await db.exec(`
      set session_replication_role = replica;
      insert into users (id, email, username) values ('${ADMIN}', 'admin@example.test', 'owner');
      set session_replication_role = origin;
      insert into partner_prospects (handle, name, kind, score, band, source, added_by) values
        ('from_bot', 'Bot', 'podcast', 4, '1k-10k', 'bot', null),
        ('pasted', 'Pasted', 'fantasy', 3, '0-1k', 'paste', '${ADMIN}');
      insert into partner_prospect_status_changes (prospect_id, status, changed_by)
        select id, 'new', added_by from partner_prospects;
      insert into partner_prospect_status_changes (prospect_id, status, changed_by)
        select id, 'dm_sent', '${ADMIN}' from partner_prospects where handle = 'from_bot';
      insert into partner_prospect_status_changes (prospect_id, status, changed_by, created_at)
        select id, 'replied', null, now() + interval '1 minute'
        from partner_prospects where handle = 'from_bot';
    `);
    await db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, MIGRATION), 'utf8'));
  }, 120_000);

  afterAll(async () => {
    await db.close();
  });

  it('gives the bot the first status of the prospects its rounds brought, and the admin the rest', async () => {
    expect(await sourceOf(db, 'from_bot', 'new')).toBe('bot');
    expect(await sourceOf(db, 'from_bot', 'dm_sent')).toBe('admin');
    // An admin deleted since leaves a change with no author, and it stays an admin's.
    expect(await sourceOf(db, 'from_bot', 'replied')).toBe('admin');
    expect(await sourceOf(db, 'pasted', 'new')).toBe('admin');
  });

  // The site in production is one release behind when the migration lands.
  it("still takes the previous release's status change, which names neither column", async () => {
    await db.exec(`insert into partner_prospect_status_changes (prospect_id, status, changed_by)
      select id, 'replied', '${ADMIN}' from partner_prospects where handle = 'pasted'`);

    expect(await sourceOf(db, 'pasted', 'replied')).toBe('admin');
  });

  it('refuses a note over 500 characters and an unknown source', async () => {
    const insert = (columns: string, values: string) =>
      db.exec(`insert into partner_prospect_status_changes (prospect_id, status, ${columns})
        select id, 'stalled', ${values} from partner_prospects where handle = 'pasted'`);

    await expect(insert('note', `'${'x'.repeat(501)}'`)).rejects.toThrow(/note_length/);
    await expect(insert('source', `'someone'`)).rejects.toThrow(/source_check/);
    await expect(insert('source, note', `'bot', '${'x'.repeat(500)}'`)).resolves.toBeDefined();
  });
});
