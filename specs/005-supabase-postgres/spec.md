# Feature Specification: Game Data on Supabase Postgres

**Linear**: RED-5 (https://linear.app/redzonegame/issue/RED-5/trocar-o-sqlite-pelo-postgres-do-supabase-local)

**Feature Branch**: `lpansarini/red-5-trocar-o-sqlite-pelo-postgres-do-supabase-local`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "Linear RED-5, Trocar o SQLite pelo Postgres do Supabase local,
started with /start-issue. The game stops storing its data in SQLite and stores it in the Supabase
Postgres database. Development and manual tests run only against a local Supabase, never against
the real project. Automated tests keep running without Docker."

## Original Issue

**Title**: Trocar o SQLite pelo Postgres do Supabase local

**Project**: Modo Carreira · **Milestone**: Fase 0 · Supabase e migrations · **Labels**: Feature ·
**Blocks**: RED-6, RED-9, RED-11 · **Related**: RED-8 (desktop decision), RED-24 ·
**Comments**: none

**Links attached to the issue**:

- Plano: Modo Carreira Endzone (seção 5, Supabase local e migrations):
  https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> Hoje o backend grava o jogo num SQLite (`drizzle.config.ts` com `dialect: 'sqlite'`, driver
> `better-sqlite3`). O Supabase só faz o login. Em 2026-10-06 ficou decidido remover o SQLite: o
> jogo passa a usar o Postgres do Supabase, e o desenvolvimento e os testes manuais rodam num
> Supabase local (`supabase start`, no Docker), sem nunca tocar no projeto real.
>
> ## Escopo
>
> - `supabase init` com o `supabase/config.toml` versionado, e instruções de `supabase start` e
>   `supabase db reset`.
> - Os 10 arquivos de `packages/backend/src/db/schema` passam de `sqlite-core` para `pg-core`.
> - `drizzle.config.ts` com `dialect: 'postgresql'`, `out: '../../supabase/migrations'`,
>   `migrations: { prefix: 'supabase' }` e `DATABASE_URL`. As migrations antigas do SQLite (0000
>   a 0005) dão lugar a uma migration inicial em Postgres.
> - `db/connection.ts` com `postgres-js`. Sai o `better-sqlite3`.
> - 72 chamadas específicas do SQLite em 18 arquivos, a maioria `.all()`, `.get()` e `.run()`
>   síncronos, viram consultas com `await`. As 3 transações viram transações assíncronas.
> - Testes: os 32 arquivos que usam `initTestDatabase` (SQLite em memória) passam a usar PGlite,
>   aplicando as mesmas migrations. `yarn test` e o pre-push continuam sem precisar de Docker.
> - Sai a infraestrutura do SQLite: `migrate.ts`, `schema-check.ts`, `electron-db-init.ts` e as
>   rotas `/api/database/migrate` e `/seed`.
> - Times, estádios e o elenco base entram por migration, para chegarem também à produção. Os
>   jogadores são gerados uma vez com semente fixa. O `supabase/seed.sql` fica só com dados de
>   teste locais.
> - `.env.development.local` (ignorado pelo git) com as variáveis locais. O backend passa a
>   carregar o `.env` da raiz e, em desenvolvimento, esse arquivo por cima.
> - Trava em desenvolvimento: o backend recusa subir com `SUPABASE_URL` ou `DATABASE_URL` fora de
>   `127.0.0.1` ou `localhost`.
> - Antes da primeira migration: conferir se o projeto Supabase real já tem tabelas
>   (`supabase link` e `supabase db pull`). Se tiver, a migration inicial parte delas.
>
> ## Pronto quando
>
> - O app em `localhost:5173` roda contra o Supabase local, do login até jogar e avançar uma
>   semana.
> - `yarn test` passa em todos os workspaces sem Docker.
> - Não sobra referência a SQLite ou `better-sqlite3` no código.
>
> ## Referências
>
> Plano e arquitetura, seção 5: https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

## User Scenarios & Testing _(mandatory)_

The people served by this feature are the developer who plays and tests the game, and everyone
who later receives the project. For players, nothing changes: every screen and every game behaves
as before.

### User Story 1 - Play the game locally on Supabase (Priority: P1)

The developer starts the local Supabase, resets it and opens the app. They sign up or log in with a
local test account, pick a team, play the week's game live and advance the week, exactly as today.
All of it is stored in the local Supabase database, and nothing touches the real project.

**Why this priority**: This is the issue's main "done when", and the base for every later feature
(RED-6, RED-7, RED-9, RED-11).

**Independent Test**: With the local Supabase running and freshly reset, open the app, log in with
a local test account, play a full game and advance the week. Check in the local database browser
that the game, its plays and the standings were saved.

**Acceptance Scenarios**:

1. **Given** the local Supabase is running and freshly reset, **When** the developer opens the app
   and signs up with a test e-mail, **Then** the account is created locally without any e-mail
   confirmation step and without reaching the real project.
2. **Given** a logged-in local account, **When** the developer picks a team, plays the week's game
   live and advances the week, **Then** every step behaves as it does today, and the game, its
   plays, both teams' stats and the standings are stored in the local database.
3. **Given** a week was played locally, **When** the developer compares the standings, the player
   leaders and the play-by-play shown by the app with what is stored, **Then** they match.

---

### User Story 2 - Run the automated tests without Docker (Priority: P2)

The developer runs the full test suite, and the push hook does the same, without starting Docker or
any database server. The tests run against an in-memory copy of the same database engine, built
from the same migrations the real project will get.

**Why this priority**: The pre-push gate runs the whole suite on every push. If it needed Docker,
every push would depend on a running container.

**Independent Test**: Stop Docker and run the full test suite of every workspace: it passes.

**Acceptance Scenarios**:

1. **Given** no database server is running on the machine, **When** the developer runs the full
   test suite, **Then** every workspace passes.
2. **Given** a test needs a database, **When** it starts, **Then** it gets a fresh database built
   from the versioned migrations, isolated from every other test file.
3. **Given** a schema change with its new migration, **When** the tests run, **Then** they run
   against the changed schema without any manual step.

---

### User Story 3 - Be protected from the real project (Priority: P3)

During development, the backend only talks to a database and an auth service on the developer's
own machine. If its settings point anywhere else (for example, the shared settings file still
holding the real project's address), it refuses to start and says which setting is wrong.

**Why this priority**: The real project must never be touched from a developer machine
(constitution, principle V). Today the shared settings file already points to the real project.

**Independent Test**: Start the backend in development with the auth address or the database
address pointing to a non-local host: it refuses to start and names the setting.

**Acceptance Scenarios**:

1. **Given** development mode and a non-local auth address, **When** the backend starts, **Then**
   it stops before serving any request and names the auth setting as the cause.
2. **Given** development mode and a non-local database address, **When** the backend starts,
   **Then** it stops before serving any request and names the database setting as the cause.
3. **Given** the shared settings file points to the real project and the development-only file
   points to the local Supabase, **When** the backend starts in development, **Then** it uses the
   local values and starts normally.

---

### User Story 4 - Get the same game data in every environment (Priority: P4)

The league's reference data (the 32 teams, their stadiums and the base roster with every player's
attributes) arrives through the versioned migrations, identical in every environment: each
developer's machine, the tests and, later, the real project. Local test data, such as a season
already in progress, stays apart and never reaches the real project.

**Why this priority**: Players are generated by code today, so two machines can end up with
different rosters, and the real project would have none.

**Independent Test**: Reset the local database twice and compare the teams, players and ratings
between the two resets: they are identical.

**Acceptance Scenarios**:

1. **Given** two resets of the local database, **When** the reference data is compared, **Then**
   teams, stadiums, players and attributes are identical.
2. **Given** a reset of the local database, **When** it finishes, **Then** the local test data
   (a regular season in progress, at week 1, with its schedule) is present and the game is
   playable.
3. **Given** the migrations that will reach the real project, **When** they are reviewed, **Then**
   they hold the reference data and none of the local test data.

---

### User Story 5 - Change the schema through versioned migrations (Priority: P5)

When a feature changes the database, the developer edits the schema definition and generates a new
migration file in the shared migrations folder. A local reset applies it. The SQLite-era migrations
and tools are gone, so there is one way to change the database.

**Why this priority**: RED-6 applies these migrations to the real project through CI. This story
makes the migrations correct and complete before that exists.

**Independent Test**: Add a column to a table, generate the migration, reset the local database
and see the column.

**Acceptance Scenarios**:

1. **Given** a change to the schema definition, **When** the developer generates migrations,
   **Then** exactly one new migration file appears in the shared migrations folder, in the format
   the Supabase tooling applies.
2. **Given** a new migration file, **When** the local database is reset, **Then** the change is
   applied.
3. **Given** the repository after this feature, **When** it is searched, **Then** there is one
   initial migration for the current schema, and none of the SQLite migrations, the SQLite driver
   or the SQLite-only tools remain.

---

### User Story 6 - Adjust league rules in the database (Priority: P6)

The league's rules (salary cap, floor, minimum salaries, roster limits, season length, playoff
format) live in the database with today's values. Changing one there changes how the game applies
it, without touching the code. Later, leagues with friends and careers can each have their own
rules.

**Why this priority**: Added by the user during planning (2026-10-06), so that configuration is
organized in one place. It does not change any behavior while the values stay the same.

**Independent Test**: Lower the salary cap in the local database browser and check that the
dashboard's salary cap card shows the new cap and that a signing over it is refused.

**Acceptance Scenarios**:

1. **Given** a fresh reset, **When** the league rules are read, **Then** they hold today's values
   ($255.4M cap, $214.65M floor, 53 active, 16 practice squad, 18 weeks).
2. **Given** the salary cap is changed in the database, **When** the roster rules run, **Then** they
   use the new value without a code change.

### Edge Cases

- The local Supabase is not running when the backend starts: the backend stops with a message that
  says the local database cannot be reached, instead of hanging or retrying forever.
- Another project's local Supabase already uses the default local ports: the game's local stack
  either uses its own ports or the start command says which port is taken.
- Two development stacks run at once (the main folder and a worktree) against the same local
  database: they share data and the in-memory background games of one stack are invisible to the
  other. The documentation says to run one stack at a time.
- The local database is reset while the backend is running: the backend's in-memory background
  games point to games that no longer exist. The documentation says to restart the backend after a
  reset.
- A schema change is made without generating its migration: the tests (built from migrations) and
  the local reset disagree with the code and fail. The automated check against this is RED-6.
- A season in progress in the old SQLite file: it is not carried over (FR-019); the developer
  starts fresh from the reset.

## Requirements _(mandatory)_

### Functional Requirements

**Local environment**

- **FR-001**: The repository MUST include a versioned local Supabase configuration, so that one
  start command gives the developer the auth service and the database the game uses.
- **FR-002**: The repository MUST document how to start, stop and reset the local environment, and
  how to reach its database browser.
- **FR-003**: Resetting the local database MUST rebuild it from the versioned migrations and load
  the local test data, ending with a playable regular season at week 1.
- **FR-004**: Local accounts MUST be creatable from the app's own signup, with no e-mail
  confirmation step.
- **FR-005**: The backend MUST read its settings from the repository root, with a development-only
  file that git ignores overriding the shared settings.
- **FR-006**: In development, the backend MUST refuse to start when the auth address or the
  database address is not on the local machine, and MUST name the setting that caused it.

**Storage and behavior parity**

- **FR-007**: All game data MUST be stored in the Supabase database: teams, stadiums, players and
  their attributes, seasons, games, plays, team and player stats, users and their settings, game
  settings and saved games.
- **FR-008**: For the same data, every screen and every server response MUST behave as before:
  season flow, live game, background games, standings, leaders, roster and the dev tools.
- **FR-009**: The simulation MUST stay deterministic: the same seed and inputs produce the same
  game.

**Migrations and reference data**

- **FR-010**: The schema MUST be defined once, and every change MUST produce a new versioned
  migration file in a shared folder, in the format the Supabase tooling applies.
- **FR-011**: A single initial migration MUST create the whole current schema, replacing the
  SQLite migrations.
- **FR-012**: The reference data (32 teams, stadiums and the base roster with every field a player
  has today) MUST be delivered by migration and MUST be identical on every reset. The base roster is
  generated once with a fixed seed and stored, not generated again on each reset.
- **FR-013**: Local test data MUST live apart from the migrations and MUST never reach the real
  project.
- **FR-014**: Before the initial migration is final, the real project's current tables MUST be
  checked. If game tables exist there, the initial migration MUST start from them.
  Checked on 2026-10-07: the real project's `public` schema holds `newsletter_signups`,
  `newsletter_signups_analytics` and a `users` table of another shape (`uuid` ids, `timestamptz`
  dates, phone and birth date, 2 rows) that the game does not use yet. Decided the same day: that
  table becomes the game's users table, since every user is a player. The schema takes its shape
  (`uuid` id, `timestamptz` dates, its extra columns) plus the `display_name` the game uses. On a
  new database the initial migration creates it; on the real project it keeps the table and its
  rows, adds `display_name`, and turns `favorite_team_id` into text, emptied, because the game's
  team ids are text and the old values point to no team of the game. `user_settings` and
  `saved_games` reference it by `uuid`. API responses keep returning ISO dates.

**Automated tests**

- **FR-015**: The full test suite of every workspace MUST run without Docker or a database server,
  on an in-memory database built from the same migrations.
- **FR-016**: Every test that passes today MUST still pass. A test that relied on SQLite-specific
  behavior MUST be rewritten to assert the same user-visible or persisted outcome, not removed.

**Removal**

- **FR-017**: The SQLite driver, the in-app migration runner, the schema checker, the desktop app's
  local database setup and the database migrate and seed endpoints MUST be removed.
- **FR-018**: No reference to SQLite MUST remain in the code, the configuration or the developer
  documentation (for example, the database commands in `CLAUDE.md`).

**Decisions taken on 2026-10-06**

- **FR-019**: The user's current local season (week 7, Green Bay) in the SQLite file MUST NOT be
  carried over. After the switch, the local game starts fresh from the reset, at week 1. The old
  SQLite file stays on disk, unused, and this feature does not delete it.
- **FR-020**: With its local database removed, the desktop app MUST keep opening in development
  against the local backend, like the browser. Packaged desktop builds are unsupported until RED-8
  decides the desktop's future, and the developer documentation MUST say so.

  Amended on 2026-10-07: `yarn dev:desktop` did not open on this branch, and the user retired the
  desktop app (recorded on RED-8). This feature no longer keeps it working; RED-34 removes it. The
  developer documentation MUST say the desktop is retired.

**Added on 2026-10-06, during planning**

- **FR-021**: The league rules the game uses today MUST live in the database, delivered by
  migration with today's values:
  - salary cap ($255.4M) and salary floor ($214.65M);
  - rookie and veteran minimum salaries;
  - active roster limit (53) and practice squad limit (16);
  - regular season length (18 weeks) and the playoff format.
    The roster and salary cap rules MUST read them from the database, so changing a value there
    changes the rule with no code change. The dashboard's salary cap card MUST show the cap from
    the database (added on 2026-10-07: the card used a fixed $255.0M of its own).
- **FR-022**: The game's tables MUST NOT be readable or writable through the Supabase data API,
  neither with the public key nor with a logged-in user's key. Only the game server reaches them.
  Per-user access policies come with the NestJS API.
- **FR-023**: Background games and the live game MUST NOT record a play twice, start a game twice or
  finalize a game twice, even now that every database call takes real time. Finalizing a game,
  advancing the week and resetting the season MUST each save all of their changes or none.
- **FR-024**: The simulation's calibration constants stay in the code. Moving them to the database
  is a separate issue.

### Key Entities _(include if feature involves data)_

- **Local environment**: the auth service, the database and the database browser running on the
  developer's machine, defined by the versioned local configuration.
- **Migration**: one versioned, append-only change to the database: schema or reference data. The
  same files build the local database, the test databases and, through RED-6, the real project.
- **Reference data**: the league's fixed starting data (teams, stadiums, base roster with
  attributes), the same everywhere.
- **Local test data**: data only for local play and manual tests, such as a season in progress.
  Never part of the migrations.
- **Environment settings**: the auth address and keys and the database address. They are shared in
  the root settings file and overridden locally by a git-ignored development file.
- **League rules**: the league's configurable rules (salary cap and floor, minimum salaries, roster
  limits, season length, playoff format), stored in the database and read by the game's rules.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Following the documented steps, a developer with the tools installed goes from a
  fresh clone to playing a game locally in under 15 minutes.
- **SC-002**: Resetting the local database back to a playable season takes under 2 minutes.
- **SC-003**: The full automated test suite passes with no database server running on the machine.
- **SC-004**: In 100% of attempts, the backend in development refuses to start with a non-local
  auth or database address, before serving any request.
- **SC-005**: Two independent resets produce identical reference data, with zero differences in
  teams, players or ratings.
- **SC-006**: After a full week played locally, standings, leaders and play-by-play shown by the app
  match the stored data in 100% of the checks of the existing season audit.
- **SC-007**: The repository has zero references to SQLite or its driver.
- **SC-008**: Changing the salary cap in the database changes the cap the dashboard shows and the
  cap the game enforces, with zero code changes.
- **SC-009**: After a full season of background games played locally, no game has a duplicated play
  or a doubled result in the standings.
- **SC-010**: With the public key or a user's key, 100% of attempts to read or write a game table
  through the Supabase data API are refused.

## Assumptions

- The real Supabase project only serves login today, as far as the code shows. Checking its tables
  (FR-014) needs a Supabase CLI login on the account that owns it, which is not reachable from this
  session, so the developer runs that check.
- The tables keep their current shape and meaning. The users table stays the game's own copy of the
  login users, in the real project's `users` table (FR-014); linking it to the auth service's users
  is not part of this feature.
- The in-memory background game workers keep working as today; only where they store results
  changes.
- Applying migrations to the real project is RED-6. Checking the login token and per-user access
  policies come with the NestJS API (decided on 2026-10-06: NestJS in the style of the user's other
  API project, Drizzle, REST plus GraphQL where clients shape the data). None of them is part of
  this feature, which keeps the current Express server.
- The `player_attributes` table exists but nothing writes or reads it today. The simulation derives
  attributes from each player's overall rating at runtime. It stays empty, as today.
- The existing season audit (comparing API responses with the stored data) is the reference for
  checking that behavior did not change.
- The season length and the playoff format are stored in the league rules but not read yet: the
  schedule and the playoff bracket keep their fixed format (7 seeds per conference) until a later
  issue, such as careers (RED-11), makes them follow the rules. Decided on 2026-10-07.
