# Database Migrations

The game's schema is defined in `packages/database/src/schema`. Every change reaches a database as
a migration in `supabase/migrations`: a SQL file named `<14-digit timestamp>_<name>.sql`, applied in
timestamp order. `yarn db:reset` rebuilds the local database from all of them.

## Making a migration

- **Schema change**: edit the schema, run `yarn db:generate`, and commit the new SQL file together
  with the `meta/` files drizzle-kit updates.
- **SQL that drizzle-kit cannot express** (a backfill, a function, a constraint it does not model):
  `yarn workspace @endzone/tools drizzle-kit generate --custom --name <name>` creates an empty
  file in drizzle-kit's journal; write the SQL there.
- **Data only**: a file that changes no schema, such as the ones `yarn db:reference-data` and
  `yarn db:real-rosters` write,
  does not need drizzle-kit's journal. It still needs the timestamped name.

Run `yarn db:reset` afterwards to apply the whole chain locally.

## Rules

1. **A migration on main is never edited or removed.** Every change is a new file. The real
   project records each version once, so an edited file never runs there again. A removed one
   stops every later push with this error:
   `Remote migration versions not found in local migrations directory.`
2. **Removing a column or table takes two steps.** First a change that stops the code from using
   it; then, in a later release, a migration that drops it. The code running in production may be
   one version behind the database.
3. **No statement that cannot run inside a transaction**: `CREATE INDEX CONCURRENTLY`,
   `REINDEX … CONCURRENTLY`, `VACUUM`, `ALTER SYSTEM` and `CLUSTER`. Each migration is applied in a
   single transaction, so a failure leaves nothing behind; these statements break that.
4. **No developer machine applies migrations to the real project.** Only Supabase's deployment
   does, on a push to main. The database scripts refuse to run against anything but the local Supabase.

## What CI checks

| Check (in "CI Pipeline")                            | Runs on             | Fails when                                                                                                                      | Fix                                                                                                  |
| --------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Migrations → Schema matches its migrations          | pull requests, main | `yarn db:generate` writes a file, or times out asking whether a change is a rename                                              | Run `yarn db:generate` locally and commit what it writes                                             |
| Migrations → Pull request keeps the migration rules | pull requests       | the pull request changes or removes a migration on main, adds one not newer than main's newest, or uses a statement from rule 3 | Write a new migration; generate it again after updating the branch with main; take the statement out |
| Migrations → Migrations apply from zero             | pull requests, main | a migration fails on an empty Supabase database                                                                                 | Fix the migration; the error names it                                                                |

`yarn workspace @endzone/tools run db:check-migrations [baseRef]` runs the rules check locally;
`baseRef` defaults to `HEAD^1`.

Before merging a pull request with a migration, update it with main ("Update branch"), so the rules
check compares it with the newest main. **Merge only on green**: branch protection is not available
for this repository, so a failing check does not disable the merge button, and Supabase deploys
whatever reaches main without waiting for these checks. `yarn ship <PR>` is the merge gate: it merges
only a head whose `local-ci` is green.

## How the real project receives migrations

Supabase's GitHub integration deploys every push to main to the real project. It reads the
project's migration history and applies the files of `supabase/migrations` it lacks, in timestamp
order, each in its own transaction, recording each one. The dashboard lists the applied versions under Database → Migrations.

The deployment also publishes the Edge Functions and Storage buckets declared in
`supabase/config.toml` (none today) and ignores its Auth, API and seed settings, which only shape
the local stack.

On GitHub, the deployment reports as the commit's `Supabase Preview` check, despite the name: it
links to the real project, and its times match the dashboard's deployment history (compared on
2026-10-11 for `28aebee` and `d1c85b4`). The "Publish site" job in "CI Pipeline" reads it before
publishing redzoneboss.com: it waits while the check is pending, and does not publish when it failed
or never appeared, so the site never goes out ahead of its schema. No deployment has failed since
the integration was connected, so how a failure reports is expected, not yet seen.

### Setup (once, in the Supabase dashboard)

Project Settings → Integrations → GitHub:

1. Authorize GitHub and allow the Supabase app on `endzone-manager/endzone-simulator`.
2. Working directory `.`, production branch `main`, "Deploy to production" on.
3. Automatic branching off: preview branches per pull request need the Pro plan.
4. Optionally, turn on branch notifications to get failed deployments by email.

GitHub holds no credential for the real project: the Supabase app is the connection, and no
workflow uses a Supabase secret.

### Where the real project started

Before this repository managed it, the real project already had tables, functions and policies
(the newsletter's, a `users` table, leftovers of an older design). `20261007210000_remote_schema.sql`
brings all of them to every other database, from a read-only dump taken on 2026-10-07. On the real
project it changes nothing. So local, tests and CI run on the same schema as the real project, and
any later change to those objects is a new migration, like any other.

Three of those reach the game. A username has 3 to 20 letters, digits or underscores. Every
`users` row needs a matching `auth.users` row (the Supabase account). And signing up creates the
`users` row through the `on_auth_user_created` trigger on `auth.users`, whose function makes a
valid, unique username from the email or the sign-up metadata; a username the table refused used
to fail the whole sign-up.

## When a deployment fails

The deployment's log in the Supabase dashboard names the step and the migration that failed.

- **Nothing deployed after a merge**: check that the integration is still connected and "Deploy to
  production" is on.
- **The site did not publish**: "Publish site" names the Supabase check that failed or never
  appeared. Once that commit's deployment succeeds, "Re-run failed jobs" publishes it; when the fix
  is a new migration, its own push publishes the site.
- **The project is paused or unreachable**: the next deployment applies whatever is still pending.
- **A migration fails on the real project**, often because real data breaks a new constraint: the
  log names the file, and nothing from it was applied or recorded. Every later deployment stops on
  the same file until it is fixed. Check under Database → Migrations that its version is missing,
  then fix that file in a pull request. The rules check flags the change; merge it knowingly, since
  the file never reached the real project.
- **`Remote migration versions not found in local migrations directory.`**: the real project's
  history (`supabase_migrations.schema_migrations`) lists a version with no file here. The real
  project had 10 such rows from older work, removed on 2026-10-08 (copy kept in
  `supabase_migrations.schema_migrations_backup_20261008`). If it happens again, find out where the
  version came from before deleting its row; deleting it is what `supabase migration repair
--status reverted` does.
- **`Found local migration files to be inserted before the last migration on remote database.`**:
  a migration merged after a newer one, usually because main moved after the pull request's checks
  ran. Rename it to a newer timestamp (`git mv`) in a pull request and merge it knowingly over the
  rules check, for the same reason.
