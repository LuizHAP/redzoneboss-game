// A Supabase database comes with these roles, their grants on public tables and the auth schema;
// PGlite is plain Postgres. The migrations taken from the real project name them in policies and in
// the users foreign key, and auth.uid() reads the request's user as Supabase's does.
export const SUPABASE_PLATFORM_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key, email text, raw_user_meta_data jsonb, raw_app_meta_data jsonb,
    last_sign_in_at timestamptz
  );
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create function auth.role() returns text language sql stable as $$ select null::text $$;
`;
