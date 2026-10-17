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

// The real project's users and newsletter tables as its schema dump showed them on 2026-10-07. Its
// users table becomes the game's: the migrations must apply on top of all this and keep its rows.
const REAL_PROJECT_TABLES = `
  create function public.update_updated_at_column() returns trigger language plpgsql as $$
  begin new.updated_at = now(); return new; end $$;
  create table public.users (
    id uuid not null,
    email text not null,
    username text not null,
    avatar_url text,
    favorite_team_id uuid,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null,
    phone_number varchar(20),
    profile_picture_url varchar(500),
    date_of_birth date,
    last_login_at timestamptz,
    constraint users_pkey primary key (id),
    constraint users_email_key unique (email),
    constraint users_username_key unique (username),
    constraint username_format check (username ~ '^[a-zA-Z0-9_]+$'),
    constraint username_length check (char_length(username) >= 3 and char_length(username) <= 20),
    constraint users_id_fkey foreign key (id) references auth.users (id) on delete cascade
  );
  create index idx_users_favorite_team on public.users using btree (favorite_team_id);
  create trigger trigger_users_updated_at before update on public.users
    for each row execute function public.update_updated_at_column();
  alter table public.users enable row level security;
  create policy users_select_public on public.users for select using (true);
  create policy users_update_own on public.users for update
    using (auth.uid() = id) with check (auth.uid() = id);
  insert into auth.users (id) values
    ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
  insert into public.users (id, email, username, favorite_team_id) values
    ('00000000-0000-0000-0000-000000000001', 'first@example.test', 'first', '00000000-0000-0000-0000-0000000000aa'),
    ('00000000-0000-0000-0000-000000000002', 'second@example.test', 'second', null);
  create table public.newsletter_signups (
    id uuid default gen_random_uuid() not null,
    email text not null,
    name text not null,
    language text not null,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    ip_address text,
    user_agent text,
    source text default 'website',
    constraint newsletter_signups_pkey primary key (id),
    constraint newsletter_signups_email_key unique (email)
  );
  insert into public.newsletter_signups (email, name, language) values ('fan@example.test', 'Fan', 'pt-BR');
  create view public.newsletter_signups_analytics as
    select date(created_at) as signup_date, language, count(*) as total_signups
    from public.newsletter_signups group by date(created_at), language;
`;

describe('the migrations on the real project', () => {
  let client: PGlite | undefined;

  afterEach(async () => {
    await client?.close();
  });

  it('take over its users table, keeping the rows and giving it the shape the game uses', async () => {
    client = new PGlite();
    await client.exec(SUPABASE_PLATFORM_STUBS);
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
    const newsletter = await client.query<{ total: number }>(
      'select count(*)::int as total from public.newsletter_signups'
    );
    expect(newsletter.rows[0]?.total).toBe(1);
  });
});
