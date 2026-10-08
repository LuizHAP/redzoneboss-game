# Research: Migrations Applied by CI on Main

Checked on 2026-10-07 against the Supabase CLI source (`supabase/cli`, branch `develop`), the
GitHub Docs and this repository after RED-5 merged (`49feb0a`).

## R1. Where the real project's credentials live

_Superseded by R10: the real project is reached by Supabase's GitHub integration, not by a job in
this repository._

- **Decision**: three repository secrets, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` and
  `SUPABASE_PROJECT_REF`, set as `env` only on the job that applies migrations.
- **Rationale**: on GitHub Free, environments, environment secrets and deployment branches exist
  only in public repositories, and organization secrets do not reach private repositories. The
  organization `endzone-manager` is on Free and the repository is private (checked through the API).
  The user chose this option (spec, Clarifications).
- **Alternatives considered**: GitHub Team, to use a `production` environment restricted to main,
  as the issue asks (paid); a public repository (exposes the code).
- **Consequences**:
  - Pull requests from forks never receive repository secrets.
  - A pull request from a branch of this repository could read them by changing the workflow.
    That risk is accepted while the maintainer is the only one with write access.
  - Branch protection is not available either, so a failing check cannot disable the merge button
    (`GET /branches/main/protection` answers 403, "Upgrade to GitHub Pro").

## R2. What `supabase db push` guarantees

- **Decision**: apply with `supabase db push`, as the issue says, after `supabase link`. List the
  pending migrations first with `supabase db push --dry-run`. Forbid the statements that break
  atomicity in new migrations (FR-004, FR-008).
- **Findings** (`apps/cli-go/pkg/migration/apply.go`, `file.go`, and `db push`'s `SIDE_EFFECTS.md`):
  - It compares the local files with `supabase_migrations.schema_migrations` on the real project.
    The pending ones are the local files after the last remote version. It creates that history
    table on the first run.
  - A local file older than the newest remote version stops the push with
    `Found local migration files to be inserted before the last migration on remote database.`
    (exit 1), unless `--include-all` is passed. A remote version without a local file stops it with
    `Remote migration versions not found in local migrations directory.`
  - Each file runs as one extended-protocol batch with a single `Sync`, which Postgres treats as
    one implicit transaction, and the history insert is part of that batch. A failing statement
    rolls the whole file back, and the history does not record it.
  - The exceptions are statements that cannot run inside a transaction:
    `CREATE [UNIQUE] INDEX CONCURRENTLY`, `REINDEX … CONCURRENTLY`, `VACUUM`, `ALTER SYSTEM` and
    `CLUSTER`. The CLI commits the open batch before each of them, so a later failure leaves the file half applied with no
    history row.
  - It prints `Applying migration <file>...` per file, ends with `Finished supabase db push.` or
    `Remote database is up to date.`, and `--dry-run` prints the plan without applying anything.
    `--yes` answers the confirmation prompt.
- **Consequences**:
  - FR-004 holds as long as migrations avoid those five statements, so the order check also
    rejects them.
  - `--include-all` is never used: the real project applies migrations in filename order, the same
    order the from-zero check proves.

## R3. Reaching the real project from GitHub Actions

_Superseded by R10: the real project is reached by Supabase's GitHub integration, not by a job in
this repository._

- **Decision**: `supabase link --project-ref "$SUPABASE_PROJECT_REF"` before the push, with
  `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` in the environment.
- **Rationale**: GitHub-hosted runners reach the internet over IPv4 only, and a Supabase project's
  direct database host is IPv6 only. Since CLI 1.136.3, a linked project is reached through the
  Supavisor pooler, which answers on IPv4. The CLI also checks that `[db] major_version` in
  `supabase/config.toml` (17) matches the real project and warns when it does not.
- **Open item**: the real project's Postgres version was never checked. RED-5 assumed 17. The user
  checks it once (quickstart, step 1) before the first run. If it is not 17, planning stops: the
  local stack and PGlite both run 17.

## R4. Runs that never overlap

_Superseded by R10: the real project is reached by Supabase's GitHub integration, not by a job in
this repository._

- **Decision**: the `migrate` job in the existing `ci.yml`, with job-level
  `concurrency: { group: supabase-production-migrations, cancel-in-progress: false }`.
- **Findings**: in a concurrency group, at most one run is pending by default, and a newer pending
  run replaces it. `queue: max` keeps up to 100 pending runs in FIFO order, but GitHub supports
  `queue` only at the workflow level, not on a job.
- **Rationale**: the issue asks for a `migrate` job after `test` and `build` in the same pipeline.
  A replaced run loses nothing: the newer run comes from a later main commit, which holds every
  migration of the replaced one, and `db push` applies all of them. The spec's FR-003 was amended
  to say so.
- **Alternatives considered**: a separate workflow started by `workflow_run` when "CI Pipeline"
  succeeds on main, with workflow-level `queue: max`. It keeps every run, but needs a second file,
  checks out `workflow_run.head_sha` by hand, and drifts from the issue's design for no practical
  gain.

## R5. The schema check

- **Decision**: in CI, run `yarn db:generate`, then fail if
  `git status --porcelain -- supabase/migrations` is not empty, listing the files and the fix.
- **Findings**:
  - `drizzle-kit generate` needs no database: with `DATABASE_URL` unset, on main it prints
    `No schema changes, nothing to migrate` and writes nothing.
  - When a change is ambiguous, such as a renamed column, drizzle-kit asks on the terminal whether
    it is a rename. CI has no terminal, so the step gets a 3-minute timeout: a timeout also means
    the migration is missing, and the developer generates it locally.
  - Hand-written migrations made with `drizzle-kit generate --custom` (league rules) are in
    drizzle-kit's journal. Data-only files written outside it (the reference data) change no
    schema, so drizzle-kit ignores them. Neither shows up as missing.

## R6. The from-zero check

- **Decision**: start an empty local Supabase database with no migrations, then apply every
  migration with `supabase db push --db-url` against it.
  - `supabase db start --workdir "$RUNNER_TEMP/fresh"`, where that folder holds a copy of
    `supabase/config.toml` and an empty `migrations` folder. The database comes up with the
    platform's schemas and roles (`auth`, `anon`, `authenticated`, `service_role`) and nothing else.
  - `supabase db push --db-url <local database>?sslmode=disable --yes` from the repository root
    then applies the chain the same way the real project receives it, including the first-run
    creation of the history table. `--db-url` asks for SSL by default, and the local database has
    none.
- **Rationale**: FR-007 asks for the same mechanism as the real project. A plain `supabase db start`
  at the root would apply the migrations through the CLI's local bootstrap, a different code path
  (the CLI source notes that local `db start` and `db reset` no longer go through the batch apply
  used by remote pushes).
- **Alternatives considered**:
  - a plain `postgres:17` service container with `psql`: no platform roles or schemas, and a
    different apply mechanism;
  - the full `supabase start`: pulls about a dozen images for services the check does not use.
- **CLI version**: `supabase/setup-cli@v3` pinned to `2.117.0`, the version installed for local
  development, in both jobs.

## R7. The order and edit checks

- **Decision**: a small TypeScript command in the backend workspace,
  `yarn workspace @endzone/backend run db:check-migrations`, run only on pull requests. Its logic
  is a pure function with unit tests; a thin reader gets the changes from git.
- **Findings**:
  - On `pull_request`, `actions/checkout` checks out the merge commit `refs/pull/<n>/merge`, whose
    first parent is main's tip.
  - `git diff --name-status --no-renames HEAD^1 HEAD -- supabase/migrations` lists what the pull
    request adds (`A`), changes (`M`) or removes (`D`); a rename shows as `D` plus `A`.
  - `git ls-tree --name-only HEAD^1 supabase/migrations/` lists the migrations already on main.
  - `fetch-depth: 2` is enough.
- **Rules**:
  - an `M` or `D` on a `.sql` file breaks the never-edit rule (FR-009); `meta/` is exempt;
  - an added `.sql` whose 14-digit version is not greater than the newest one on main is out of
    order (FR-008);
  - an added `.sql` with a statement R2 lists breaks atomicity (FR-004, FR-008). The match is a
    statement that starts with one of them, so a player called "Cluster" in the reference data does
    not trip it.
- **Why only on pull requests**: on main there is nothing to compare with. The real project
  refuses an out-of-order file by itself (R2), and the recovery after a late conflict needs a
  rename, which the edit check flags (spec, Edge Cases).
- **Alternatives considered**: shell in the workflow (untestable, and the constitution requires a
  test per rule); a check in `migrationFiles.test.ts` (it cannot see the pull request's diff).

## R8. Time added to a pull request

- **Decision**: the new `migrations` job runs after `lint`, in parallel with the tests.
- **Estimate**: install (cached) about 1 minute, generate 10 seconds, database start 1 to 2 minutes
  (image pull), push of the 196 KB reference data under 30 seconds. About 4 minutes, while the
  backend tests take about 7.5 minutes, so the time a pull request waits does not grow (SC-007).

## R9. Documentation

- **Decision**: a new `docs/DATABASE_MIGRATIONS.md`, linked from the README and from `CLAUDE.md`'s
  database section. It covers FR-010, the secrets setup, the recovery steps (failed run, late
  ordering conflict) and the rule against the five non-transactional statements.
- **Rationale**: RED-5 removed the SQLite-era migration docs. The constitution (Principle V)
  already holds the rules, so it is not amended.

## R10. Supabase's GitHub integration instead of a `migrate` job

Decided by the user after planning (spec, Clarifications).

- **Decision**: connect the real project to this repository with Supabase's GitHub integration
  (Project Settings → Integrations → GitHub), working directory `.`, production branch `main`,
  "Deploy to production" on, automatic branching off. Remove the `migrate` job and its secrets.
  Keep the `migrations` job: it is the only check before a merge.
- **Findings** (Supabase docs, GitHub integration and Branching pages):
  - "Deploy to production" applies new migrations when code is pushed or merged to the production
    branch. It is available on every plan and needs no branching; preview branches per pull request
    need the Pro plan.
  - On production it deploys migrations plus the Edge Functions and Storage buckets declared in
    `config.toml`; "All other configurations, including API, Auth, and seed files, are ignored by
    default." This `config.toml` declares no function or bucket.
  - Its workflow pulls the project's migration history and applies only what is missing, each file
    in one transaction, so FR-004's statement rule still matters.
  - Failures show in the deployment's log on the dashboard and, with branch notifications on, by
    email. It does not wait for GitHub Actions.
- **The "dump"**: `supabase db pull` turns an existing schema that is not in migrations into a
  baseline migration. It is not needed here, and would hurt:
  - the real project holds only `users` and two newsletter tables, and RED-5's initial migration
    already takes over `users` (RED-5 FR-014, `realProjectTables.test.ts`); the newsletter tables
    belong to another app and stay outside the game's migrations;
  - a pulled baseline would be dated after RED-5's migrations, so the history would hold a version
    newer than them and refuse to apply them;
  - it reaches the real project from a developer machine, which Principle V forbids.
- **Rationale**: no credential in GitHub at all (better than R1's repository secrets), no CLI or
  pooler setup (R3), and nothing to order in this repository (R4); the docs do not say whether
  Supabase's deployments can overlap (spec, Assumptions).
- **Trade-off**: the deployment does not wait for CI, and this GitHub plan cannot block a red merge.
  The developer merges only on green; the pull request checks are the gate.
- **Alternatives considered**: the `migrate` job of R1 to R4, built and dropped; it needed three
  secrets and duplicated what the integration does.
