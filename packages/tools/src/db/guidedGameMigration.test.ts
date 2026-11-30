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
const SUFFIX = '_guided_first_game.sql';

const signUp = (client: PGlite, id: string, email: string) =>
  client.query(
    `insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
     values ($1, $2, '{}'::jsonb, '{"provider":"email"}'::jsonb)`,
    [id, email]
  );

const guidedGameOf = async (client: PGlite, id: string) =>
  (await client.query<{ guided_game: string }>('select guided_game from users where id = $1', [id]))
    .rows[0]?.guided_game;

describe('the guided first game migration', () => {
  let client: PGlite | undefined;

  afterEach(async () => {
    await client?.close();
  });

  it('marks existing accounts done, starts new ones due and refuses any other state', async () => {
    const names = fs.readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith('.sql'));
    const migration = names.find((name) => name.endsWith(SUFFIX));
    expect(migration).toBeDefined();

    client = new PGlite();
    await client.exec(SUPABASE_PLATFORM_STUBS);
    for (const name of names.filter((name) => name < migration!).sort()) {
      await client.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
    }
    await signUp(client, '6f1c2b3a-0000-4000-8000-000000000021', 'before@example.test');

    await client.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, migration!), 'utf8'));
    await signUp(client, '6f1c2b3a-0000-4000-8000-000000000022', 'after@example.test');

    expect(await guidedGameOf(client, '6f1c2b3a-0000-4000-8000-000000000021')).toBe('done');
    expect(await guidedGameOf(client, '6f1c2b3a-0000-4000-8000-000000000022')).toBe('due');
    await expect(client.exec("update users set guided_game = 'other'")).rejects.toThrow(
      /users_guided_game_check/
    );
  });
});
