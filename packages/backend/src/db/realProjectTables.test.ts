import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { afterEach, describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);

// The real project already holds these tables (checked on 2026-10-07, spec FR-014). Its users table
// becomes the game's: the migrations must apply on top of it and keep its rows.
const REAL_PROJECT_TABLES = `
  create table public.users (
    id uuid primary key,
    email text not null,
    username text not null,
    avatar_url text,
    favorite_team_id uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    phone_number varchar,
    profile_picture_url varchar,
    date_of_birth date,
    last_login_at timestamptz
  );
  insert into public.users (id, email, username, favorite_team_id) values
    ('00000000-0000-0000-0000-000000000001', 'first@example.test', 'first', '00000000-0000-0000-0000-0000000000aa'),
    ('00000000-0000-0000-0000-000000000002', 'second@example.test', 'second', null);
  create table public.newsletter_signups (id uuid primary key, email text not null);
`;

describe('the migrations on the real project', () => {
  let client: PGlite | undefined;

  afterEach(async () => {
    await client?.close();
  });

  it('take over its users table, keeping the rows and giving it the shape the game uses', async () => {
    client = new PGlite();
    await client.exec(REAL_PROJECT_TABLES);

    const migrations = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((name) => name.endsWith('.sql'))
      .sort();
    for (const name of migrations) {
      await client.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
    }

    const kept = await client.query<{ username: string; favorite_team_id: string | null }>(
      'select username, favorite_team_id from public.users order by username'
    );
    expect(kept.rows).toEqual([
      { username: 'first', favorite_team_id: null },
      { username: 'second', favorite_team_id: null },
    ]);
    const columns = await client.query<{ column_name: string; data_type: string }>(
      `select column_name, data_type from information_schema.columns
       where table_schema = 'public' and table_name = 'users'
         and column_name in ('id', 'display_name', 'favorite_team_id')
       order by column_name`
    );
    expect(columns.rows).toEqual([
      { column_name: 'display_name', data_type: 'text' },
      { column_name: 'favorite_team_id', data_type: 'text' },
      { column_name: 'id', data_type: 'uuid' },
    ]);
    const settingsTarget = await client.query<{ target: string }>(
      `select confrelid::regclass::text as target from pg_constraint
       where conname = 'user_settings_user_id_users_id_fk'`
    );
    expect(settingsTarget.rows[0]?.target).toBe('users');
  });
});
