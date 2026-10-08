# Feature Specification: Migrations Applied by CI on Main

**Linear**: RED-6 (https://linear.app/redzonegame/issue/RED-6/aplicar-as-migrations-no-supabase-real-pelo-ci-da-main)

**Feature Branch**: `lpansarini/red-6-aplicar-as-migrations-no-supabase-real-pelo-ci-da-main`

**Created**: 2026-10-07

**Status**: Draft

**Input**: User description: "Linear RED-6, Aplicar as migrations no Supabase real pelo CI da main,
started with /start-issue. Migrations reach the real Supabase project only through CI, when code
lands on main. Every pull request proves that its schema has its migration and that all migrations
apply in order on an empty database."

## Original Issue

**Title**: Aplicar as migrations no Supabase real pelo CI da main

**Project**: Modo Carreira · **Milestone**: Fase 0 · Supabase e migrations · **Labels**: Feature ·
**Blocked by**: RED-5 · **Related**: RED-18 (where Express runs in production) · **Comments**: none

**Links attached to the issue**:

- Plano: Modo Carreira Endzone (seção 5, migrations na main):
  https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> As migrations ficam em `supabase/migrations`, geradas a partir do schema do Drizzle (RED-5).
> Ninguém aplica migration no projeto real a partir da própria máquina: só o CI, quando o código
> entra na main. Hoje o `.github/workflows/ci.yml` só roda lint, testes e build, sem deploy.
>
> ## Escopo
>
> - Em todo PR, duas checagens novas:
>   - schema sem migration: roda `drizzle-kit generate` e falha se aparecer um arquivo novo;
>   - migrations do zero: sobe um Postgres limpo e aplica todas, para garantir que rodam em
>     sequência.
> - No push para a main, um job `migrate` depois de `test` e `build`: `supabase/setup-cli`,
>   `supabase link --project-ref` e `supabase db push`.
> - Os segredos ficam num environment `production` do GitHub: `SUPABASE_ACCESS_TOKEN`,
>   `SUPABASE_DB_PASSWORD` e `SUPABASE_PROJECT_REF`.
> - Documentar as regras:
>   - migration aplicada nunca é editada; cada mudança é um arquivo novo;
>   - remover coluna ou tabela leva dois passos (o código para de usar, depois uma migration
>     remove), porque o código no ar pode estar uma versão atrás do banco.
>
> ## Pronto quando
>
> - Um merge na main com migration nova aplica a migration no projeto real.
> - Um PR que muda o schema sem gerar migration falha no CI.
>
> ## Referências
>
> Plano e arquitetura, seção 5 ("Migrations na main"):
> https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

## Clarifications

### Session 2026-10-07

- Q: The issue keeps the real project's credentials in a GitHub `production` environment, but on
  GitHub Free, environments and environment secrets exist only in public repositories, and this
  repository is private. Where do the credentials live? → A: Repository secrets, referenced only
  by the step that applies migrations on a push to main. The organization stays on GitHub Free.
  Pull requests from forks never receive repository secrets; a pull request from a branch of this
  repository could read them by changing the workflow, a risk accepted while the maintainer is the
  only one with write access. Superseded by the next answer: GitHub holds no credential at all.
- Q: Should migrations reach the real project through a job in this repository's CI, as the issue
  says, or through Supabase's own GitHub integration? → A: Supabase's GitHub integration, with
  "Deploy to production" on main (user, after planning). It applies new migrations on every push
  to main, works on the Free plan without branching, and keeps the project's credentials out of
  GitHub, so the `migrate` job and the repository secrets are dropped. The pull request checks
  stay. No dump of the real database is needed: RED-5's initial migration already takes over its
  `users` table (research R10).
- Q: Should the migrations start from the real project's current schema, so that from then on every
  database change is made locally as a migration and reaches the real project on push? → A: Yes
  (user). A read-only dump of its `public` schema becomes a baseline migration, dated before
  RED-5's first one and written to create only what is missing (amended: dated after them, FR-011).
  The dump is a one-off, read-only
  exception to Principle V, taken by the user, who holds that account. Local test data moving to
  migrations is RED-35.

## User Scenarios & Testing _(mandatory)_

The people involved are the developer, who opens and merges pull requests; the CI pipeline, which
checks pull requests; and Supabase's GitHub integration, which applies migrations on main. The
"real project" is the Endzone Supabase project in the cloud. Since RED-5, its schema is defined by
the files in `supabase/migrations`.

### User Story 1 - A merge to main brings the real database up to date (Priority: P1)

When a pull request with a new migration merges into main, the real project receives that migration
without anyone running a command on their own machine. A push to main without new migrations
leaves the real database as it is.

**Why this priority**: the constitution (Principle V) allows only this path to the real project.
Without it, schema changes reach the code while the real database stays behind.

**Independent Test**: merge a change that adds a harmless migration. Supabase's integration applies
it, the real project's migration history lists it, and the next push to main applies nothing.

**Acceptance Scenarios**:

1. **Given** main holds a migration the real project has not applied, **When** it is pushed to main,
   **Then** the integration applies the pending migrations in order and the real project's history
   lists them.
2. **Given** the real project has every migration on main, **When** code without migrations is
   pushed to main, **Then** the integration applies nothing.
3. **Given** a pull request whose checks fail, **When** the developer reviews it, **Then** it is not
   merged: the integration deploys whatever reaches main without waiting for CI, and this plan has
   no branch protection (see Assumptions).
4. **Given** the first deployment to the real project, which has no migration history yet but
   already holds a `users` table with 2 rows and two newsletter tables, **When** the integration
   applies RED-5's migrations, **Then** those rows and tables are kept, as RED-5 (FR-014) designed.

---

### User Story 2 - A pull request that changes the schema without its migration fails (Priority: P1)

The schema in TypeScript is the source of truth, and its migration is generated from it. A pull
request that changes the schema but forgets the migration fails in CI, and the output says how to
fix it.

**Why this priority**: it is the second item of the issue's definition of done. A forgotten
migration means the real database never receives the change, and nothing else would notice.

**Independent Test**: on a branch, add a column to a schema file without generating its migration
and open a pull request. CI fails and names the command that generates the missing migration. After
the migration is generated and pushed, the check passes.

**Acceptance Scenarios**:

1. **Given** a pull request whose schema differs from what its migrations produce, **When** CI runs,
   **Then** the check fails, lists what is missing and tells the developer to generate the
   migration and commit it.
2. **Given** a pull request whose schema matches its migrations, including hand-written ones such as
   the reference data, **When** CI runs, **Then** the check passes.

---

### User Story 3 - A pull request proves that every migration applies from zero (Priority: P2)

Every pull request applies the whole chain of migrations, in order, to an empty database of the
same kind as the real project, the way a new environment or a local reset would.

**Why this priority**: the real project and every local reset apply the full chain. A migration that
only works on top of a hand-tuned database would break both. RED-5's tests already apply the chain
to an in-memory Postgres, which lacks the platform's own schemas and roles, so this check is the one
that matches the real project.

**Independent Test**: a pull request adds a migration that references a table that does not exist.
The check fails and names that migration.

**Acceptance Scenarios**:

1. **Given** a pull request, **When** CI applies every migration in order to an empty database of
   the real project's kind, one transaction per file as Supabase applies them to the real project,
   **Then** all of them apply, or the check fails naming the first one that did not.

---

### User Story 4 - The migration rules are written where developers look (Priority: P3)

The developer documentation explains how migrations are made, the rules that protect the real
database, what each CI check guards and what to do when one fails.

**Why this priority**: the rules only work if they are known; the checks enforce part of them.

**Independent Test**: someone who has not read this spec finds in the docs how to add a column,
how to remove one, and what to do when the migration run on main fails.

**Acceptance Scenarios**:

1. **Given** the developer documentation, **When** a developer looks for the migration workflow,
   **Then** it covers creating a migration (generated or hand-written), never editing an applied
   one, removing a column or table in two steps and why, each CI check and how to fix it, and how
   the integration is set up and checked.

---

### Edge Cases

- **Two merges close together**: each deployment applies whatever is pending when it runs (see
  Assumptions on overlapping deployments).
- **A migration fails on the real project**, for example because real data breaks a new
  constraint: the deployment fails and its log names the migration. That migration leaves no
  partial change, and the ones applied before it in the same deployment stay applied.
- **A migration added by the pull request is older than the newest one on main**, because the
  branch started before another migration merged: the real project would refuse to apply it out of
  order. The pull request fails and says to regenerate the migration with a newer timestamp.
- **A pull request edits or deletes a migration that is already on main**: it fails, citing the
  rule that an applied migration is never edited.
- **The integration is disconnected or "Deploy to production" is off**: nothing reaches the real
  project. The docs say where to check it.
- **Pull requests**: GitHub holds no credential for the real project, so no job can leak one.
- **The real project is paused or unreachable**: the deployment fails, and the next one applies
  what is still pending.
- **A pull request merged with failing checks**: the integration deploys it anyway, since it does
  not wait for GitHub's checks and this plan cannot block the merge (see Assumptions). An
  out-of-order migration that reaches main is refused by the real project's migration history, so
  the deployment fails without applying it.
- **Main moves after a pull request's checks ran**: the order check compared the pull request with
  an older main. If another migration merged in between, the deployment fails as above; the fix is
  a pull request that renames the migration to a newer timestamp. The edit check flags that rename,
  and the developer merges it knowingly, since that migration never reached the real project.

## Requirements _(mandatory)_

### Functional Requirements

**Applying migrations on main**

- **FR-001**: On every push to main, Supabase's GitHub integration ("Deploy to production") MUST
  apply to the real project every migration in `supabase/migrations` that it has not applied yet,
  in filename order. It does not wait for the CI checks.

  Amended on 2026-10-07, after planning, at the user's request (Clarifications): the issue's
  `migrate` job is replaced by the integration.

- **FR-002**: Each deployment's log in the Supabase dashboard MUST show which migrations it applied,
  or that none were pending.
- **FR-003**: Dropped with the `migrate` job: deployments are Supabase's, and this repository
  cannot order them (see Assumptions).
- **FR-004**: A migration that fails MUST leave no partial change in the real project. The
  deployment MUST fail, and its log MUST name the migration. A migration MUST NOT contain the
  statements that cannot run inside a transaction (`CREATE INDEX CONCURRENTLY`,
  `REINDEX … CONCURRENTLY`, `VACUUM`, `ALTER SYSTEM`, `CLUSTER`), because they would break that
  guarantee (research R2).
- **FR-005**: GitHub MUST hold no credential for the real project. The connection is the Supabase
  GitHub app the user installs, and no workflow job references a Supabase secret.

**Checks** (FR-006 and FR-007 on every pull request and every push to main; FR-008 and FR-009 on
pull requests, since they compare a pull request with main)

- **FR-006**: Schema check: generating migrations from the current schema MUST produce no new or
  changed file in `supabase/migrations`. Otherwise the check fails, lists the files and names the
  command that generates them. It needs no database and no credentials.
- **FR-007**: From-zero check: every migration MUST apply in order to an empty database of the real
  project's kind (the same Postgres major version, with the platform's auth schema and roles),
  one transaction per file, as Supabase applies them to the real project. Otherwise the check
  fails and names the first migration that did not apply.
- **FR-008**: Order check: every migration a pull request adds MUST sort after every migration
  already on main, and MUST NOT contain the statements FR-004 forbids. Otherwise the check fails
  and says what to change.
- **FR-009**: Edit check: a pull request MUST NOT change or delete a migration file that is already
  on main. Otherwise the check fails and cites the rule. drizzle-kit's bookkeeping files in
  `supabase/migrations/meta`, which every new migration updates, are not migrations and are exempt.

**Baseline**

- **FR-011**: A migration MUST bring every other database to the real project's `public` schema
  as its dump showed it on 2026-10-07 (types, functions, tables, the view, constraints, indexes,
  triggers, row level security and policies). On the real project it MUST change nothing, so the
  real project records it as applied and keeps its rows.

  Amended during implementation: it is dated after RED-5's migrations, not before. On a new
  database it then adds the real project's objects on top of the game's tables, which ends in the
  same state, and it does not break the order rule (FR-008) that every pull request checks.

- **FR-012**: Usernames MUST follow the real project's rules (3 to 20 letters, digits or
  underscores), which reach every environment through FR-011. The game makes valid usernames from
  emails, refuses invalid ones a user types, and creates a user only with its Supabase id and
  email.

**Documentation**

- **FR-010**: The developer documentation MUST describe:
  - how to create a migration, generated from the schema or written by hand;
  - that a migration on main is never edited and every change is a new file;
  - that removing a column or table takes two steps (the code stops using it, then a later
    migration removes it), because the code running in production may be one version behind the
    database;
  - what each CI check guards and how to fix a failure;
  - how the real project receives migrations, how the integration is set up and checked, and what
    to do when a deployment fails;
  - that no developer machine applies migrations to the real project.

### Key Entities

- **Migration**: a SQL file named `<14-digit timestamp>_<name>.sql` in `supabase/migrations`,
  generated from the schema or written by hand. The timestamp sets its order. It is immutable once
  it is on main.
- **Migration history**: the real project's own record of which migrations it has applied. It
  decides what is pending.
- **Supabase GitHub integration**: the real project's connection to this repository. Working
  directory `.`, production branch `main`, "Deploy to production" on, automatic branching off.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: After a merge that adds a migration, the real project lists it as applied within 20
  minutes of the merge, with no command run by hand.
- **SC-002**: A deliberate schema change without its migration fails CI every time it is tried. The
  same branch passes once the migration is generated.
- **SC-003**: A deliberately broken migration fails the from-zero check before it can be merged.
- **SC-004**: GitHub holds no credential for the real project: no `SUPABASE_*` repository secret
  and no workflow reference to one.
- **SC-005**: After the first run, the real project's `users` table still has its 2 rows and the two
  newsletter tables keep their rows, compared before and after by the user in the Supabase
  dashboard.
- **SC-006**: A push to main without a new migration reports nothing to apply and leaves the real
  database unchanged.
- **SC-007**: The new pull request checks add at most 5 minutes to the time a pull request waits for
  CI.
- **SC-008**: After `yarn db:reset`, the local `public` schema holds every table the real project
  had before RED-5, plus the game's.

## Assumptions

- RED-5 merges into main first. It brings `supabase/migrations`, the drizzle-kit configuration that
  writes there and the local Supabase configuration.
- The first run applies RED-5's three migrations to a project that has no migration history yet. It
  already holds `users` (2 rows), `newsletter_signups` and `newsletter_signups_analytics`. RED-5's
  initial migration was written to adopt `users` and keep its rows (RED-5 FR-014), and it leaves the
  newsletter tables alone, so no preparation is needed.
- Migrations are applied automatically on every push to main, with no manual approval: the
  issue's definition of done is "a merge with a new migration applies it".
- Only the database changes. Deploying the game server is RED-18.
- There is no automatic rollback. A bad migration that was applied is undone by a new migration, in
  line with the never-edit rule.
- Branch protection is not available for this private repository on GitHub Free (checked on
  2026-10-07), so a failing check cannot disable the merge button, and the integration does not
  wait for CI. The guard is the developer merging only on green.
- The integration's "Deploy to production" works on Supabase's Free plan without branching.
  Preview branches per pull request need the Pro plan and are out of scope.
- On production, the integration deploys only migrations plus the Edge Functions and Storage
  buckets declared in `supabase/config.toml`, and ignores its Auth, API and seed settings. This
  config declares no function or bucket, so only migrations reach the real project.
- Supabase's deployments of main do not overlap. Its docs do not say so. If two ever ran at once,
  each file's transaction would let only one of them record a migration, and the other would fail
  and leave nothing behind.
- The user connects the integration in the Supabase dashboard. The agent has no access to that
  account.
- Hand-written migrations (the reference data and the league rules) count as migrations for every
  check.
- FR-008 and FR-009 go beyond the issue's text. FR-008 is needed for the definition of done to hold
  when two branches add migrations; FR-009 enforces the first documented rule.
