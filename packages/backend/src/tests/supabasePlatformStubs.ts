// A Supabase database comes with these roles and the auth schema; PGlite is plain Postgres. The
// migrations taken from the real project name them in policies and in the users foreign key.
export const SUPABASE_PLATFORM_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  create function auth.role() returns text language sql stable as $$ select null::text $$;
`;
