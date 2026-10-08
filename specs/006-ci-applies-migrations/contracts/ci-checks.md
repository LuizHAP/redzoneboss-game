# Contract: CI Checks and the Migration Run

What developers see in `.github/workflows/ci.yml` ("CI Pipeline") after this feature, and how the
real project receives migrations. Existing jobs (`lint`, `test`, `build`) do not change.

## Job `migrations` ("Migrations")

- **Runs on**: every pull request to main and every push to main, after `lint`, in parallel with
  `test`.
- **Needs**: Docker (GitHub-hosted runner), no secrets.

### Step "Schema matches its migrations" (FR-006)

- Runs `yarn db:generate`, with a 3-minute timeout.
- **Passes** when `supabase/migrations` has no new or changed file afterwards.
- **Fails** with:

  ```text
  ::error::The schema changed without its migration. Run `yarn db:generate` and commit the files below.
  ?? supabase/migrations/20261101090000_add_coach_name.sql
   M supabase/migrations/meta/_journal.json
  ```

- A timeout means drizzle-kit stopped to ask whether a change is a rename. The fix is the same:
  generate the migration locally and commit it.

### Step "Pull request keeps the migration rules" (FR-008, FR-009, pull requests only)

- Runs `yarn workspace @endzone/backend run db:check-migrations` (contract below).

### Step "Migrations apply from zero" (FR-007)

- Starts an empty Supabase database (`supabase db start` on a folder with no migrations), then runs
  `supabase db push --db-url <that database> --yes` from the repository root.
- **Passes** when the push ends with `Finished supabase db push.`.
- **Fails** with the CLI's own error, which names the file (`Applying migration <file>...`, then
  the Postgres error and `At statement: <n>`).

## Command `db:check-migrations`

```text
yarn workspace @endzone/backend run db:check-migrations [baseRef]
```

- `baseRef` defaults to `HEAD^1`, which on a pull request's merge commit is main's tip.
- Compares `baseRef` with `HEAD` under `supabase/migrations`, ignoring `meta/`.
- **Exit 0**, printing `Migration rules: OK (<n> new migration(s)).`
- **Exit 1**, printing one line per problem, then the rule's reference:

  ```text
  ::error file=supabase/migrations/20261007112601_initial_schema.sql::This migration is already on main and must not change. Write a new migration instead.
  ::error file=supabase/migrations/20261001000000_add_coach.sql::This migration is not newer than 20261007125153, the newest on main. Generate it again so it gets a newer timestamp.
  ::error file=supabase/migrations/20261101090000_index_plays.sql::"CREATE INDEX CONCURRENTLY" cannot run inside a transaction, so a failure would leave the migration half applied. Take it out of the migration.
  See docs/DATABASE_MIGRATIONS.md.
  ```

- **Exit 2** when git cannot answer (for example `baseRef` does not exist), printing git's error.

## Supabase's GitHub integration (not in this repository)

The real project receives migrations from Supabase, not from a job in `ci.yml` (research R10).

- **Settings** (Supabase dashboard, Project Settings → Integrations → GitHub):
  - repository `endzone-manager/endzone-simulator`, working directory `.`;
  - production branch `main`, "Deploy to production" on;
  - automatic branching off (preview branches need the Pro plan).
- **Runs on**: every push to main, without waiting for "CI Pipeline".
- **Does**: reads the project's migration history and applies the files of `supabase/migrations`
  it lacks, in filename order, one transaction per file. Deploys the Edge Functions and Storage
  buckets declared in `supabase/config.toml` (none today); ignores its Auth, API and seed settings.
- **Reports**: each deployment's log in the Supabase dashboard; email when branch notifications are
  on.
- **Credentials**: none in GitHub. `ci.yml` references no secret (SC-004).
