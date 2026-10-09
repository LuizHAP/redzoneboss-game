# Feature Specification: Current Season by Migration, No Local Seed

**Linear**: RED-35 (https://linear.app/redzonegame/issue/RED-35/temporada-atual-por-migration-e-fim-do-seed-local)

**Feature Branch**: `lpansarini/red-35-temporada-atual-por-migration-e-fim-do-seed-local`

**Created**: 2026-10-08

**Status**: Draft

**Input**: User description: "Linear RED-35, Temporada atual por migration e fim do seed local,
started with /start-issue. Everything the database needs comes from migrations, so local, tests
and the real project start from the same data, and the made-up season history goes away."

## Original Issue

**Title**: Temporada atual por migration e fim do seed local

**Project**: Modo Carreira · **Milestone**: Fase 0 · Supabase e migrations · **Labels**: none ·
**Related**: RED-11 (one career per user), RED-6 · **Comments**: none

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> Desde o RED-5, times, estádios, os 1.792 jogadores e as regras da liga chegam por migration, então
> valem para o local e para o projeto real. O que sobrou no `yarn db:seed`
> (`packages/backend/src/db/seeds`) só existe no local:
>
> - 4 temporadas passadas (2022 a 2025) com estatísticas de time aleatórias, um histórico inventado;
> - a temporada 2026 na semana 1, com os 256 jogos do calendário.
>
> Decidido em 2026-10-07 (opção A, no RED-6): tudo o que o banco precisa vem por migration, para o
> local e o projeto real começarem iguais, e o histórico inventado sai.
>
> ## Escopo
>
> - A temporada 2026 e o seu calendário entram numa migration nova, geradas uma vez com semente
>   fixa, como os dados de referência.
> - As 4 temporadas passadas e as estatísticas aleatórias saem, também do local.
> - Sai o `yarn db:seed` e o seeder. O `yarn db:reset` vira só `supabase db reset`.
> - O `initTestDatabase` passa a receber a temporada pelas migrations; `seed: false` continua sendo
>   um banco vazio para as suítes que montam os próprios dados.
>
> ## Pronto quando
>
> - `yarn db:reset` deixa o local na semana 1 de 2026, sem passo extra.
> - O primeiro deploy depois do merge cria a mesma temporada no projeto real.
> - `yarn test` passa sem o seeder.
>
> ## Atenção
>
> A RED-11 (uma carreira por usuário) vai mudar como as temporadas existem. Esta temporada global vai
> precisar ser convertida ou removida lá.

## Clarifications

### Session 2026-10-09

- Q: Every local reset wipes the developer's account, so they sign up again after each one. Should
  the reset leave it ready? → A: Yes, the user asked for it in this issue. The reset creates one
  confirmed account from an email and password in the local settings file, never from the
  repository, and never in the real project.

## User Scenarios & Testing _(mandatory)_

The people involved are the developer, who resets the local database and runs the tests, and the
real project, which receives migrations on every push to main (RED-6).

### User Story 1 - A local reset gives a playable season in one step (Priority: P1)

A developer resets the local database and gets the 2026 season at week 1, with its full schedule
and empty standings, without running anything else.

**Why this priority**: it is the first item of the issue's definition of done, and every local
test of the game starts from it.

**Independent Test**: run the reset on a local database that holds the old seeded seasons. The game
shows week 1 of 2026 with all of its games, and no other season exists.

**Acceptance Scenarios**:

1. **Given** a local database in any state, **When** the developer resets it, **Then** it holds the
   2026 season at week 1, its 256 regular-season games and one standings row per team at zero.
2. **Given** that reset, **When** the developer opens the game, **Then** it offers the week's game
   to play, as it does today after a reset and a seed.

---

### User Story 2 - The real project gets the same season (Priority: P1)

The first deployment after the merge creates in the real project the same season, with the same
games and standings, that a local reset creates.

**Why this priority**: it is the second item of the definition of done; the point of the issue is
that local and the real project start from the same data.

**Independent Test**: after the deployment, compare the real project's season, games and standings
with a local reset's: same counts, same game ids, weeks and teams.

**Acceptance Scenarios**:

1. **Given** the real project with no season, **When** the merge deploys, **Then** it holds the
   same 2026 season, games and standings as a local reset.

---

### User Story 3 - Tests run without the seeder (Priority: P2)

The test database gets the season from the migrations. A suite that wants an empty database still
gets one, and no test depends on the made-up past seasons.

**Why this priority**: the third item of the definition of done; the seeder goes away, and the
tests must not need it.

**Independent Test**: the whole suite passes with the seeder's code removed.

**Acceptance Scenarios**:

1. **Given** a suite that asks for the default test database, **When** it starts, **Then** the 2026
   season, its games and standings are there.
2. **Given** a suite that asks for an empty database, **When** it starts, **Then** no season, game
   or standings row is there.

---

### User Story 4 - No made-up history, and docs that match (Priority: P3)

No environment holds the four invented past seasons, and the developer docs no longer mention a
seed step.

**Why this priority**: invented history misleads anyone reading standings or history screens, and
stale docs send developers to a command that no longer exists.

**Independent Test**: search the repository for the seed command and the past seasons; read the
local setup in the docs.

**Acceptance Scenarios**:

1. **Given** any environment after this feature, **When** someone lists the seasons, **Then** only
   2026 is there.
2. **Given** the developer docs, **When** someone follows the local setup, **Then** it is the
   local stack, the local settings file and one reset, with no seed step.

---

### User Story 5 - The developer's account survives a reset (Priority: P3)

After a reset, the developer signs in with their usual local account instead of signing up again.

**Why this priority**: every reset wipes the accounts, and signing up again after each one slows
down every manual test; the user asked for it during this issue.

**Independent Test**: with an email and password in the local settings file, reset, then sign in
with them without signing up.

**Acceptance Scenarios**:

1. **Given** the local settings file names an email and a password, **When** the developer
   resets, **Then** they sign in with them right away, with no sign-up and no confirmation.
2. **Given** the local settings file names no account, **When** the developer resets, **Then** the
   reset still succeeds and says that no account was created.
3. **Given** the account already exists, **When** the account step runs again, **Then** it is not
   an error and the account is left as it is.

---

### Edge Cases

- **A local database still holding the old seeded seasons**: the reset rebuilds it from the
  migrations, so the old seasons disappear.
- **Someone runs the old seed command**: it no longer exists, and the docs no longer mention it.
- **Screens about past seasons** (season history, rankings across seasons): they show their empty
  state instead of invented numbers.
- **The calendar year moves on**: the season stays 2026; it no longer follows the machine's clock as
  the seed did.
- **The game's own season actions** (advancing weeks, resetting the season, starting the next
  one): they keep working on the season that came from the migration.
- **RED-11 (one career per user)**: this global season will have to be converted or removed there.

## Requirements _(mandatory)_

### Functional Requirements

**The season**

- **FR-001**: A migration MUST add the 2026 season as the seed creates it today (regular season,
  week 1 of 18, from 2026-09-07 to 2027-02-09), its 256-game regular-season schedule and one
  standings row per team with every count at zero.
- **FR-002**: The schedule MUST come from the game's own schedule rules, generated once with a fixed
  seed and written into the migration, like the reference data. Generating it again with the same
  seed MUST give the same migration.
- **FR-003**: The four past seasons (2022 to 2025) and their random standings MUST NOT be created
  anywhere.

**The seed goes away**

- **FR-004**: The seed command, the seeder and everything only they use MUST be removed. The local
  reset command MUST rebuild the database from the migrations alone and leave it at week 1 of 2026,
  then create the local account (FR-008).

**Tests**

- **FR-005**: The default test database MUST get the season from the migrations. The empty test
  database MUST stay empty, with the season's rows removed like the reference data's, and a suite
  that wants the migrations' season without fixtures MUST be able to keep it.
- **FR-006**: Tests that relied on the invented seasons MUST build the data they need, keeping
  their assertions.

**The local account**

- **FR-008**: After the migrations, the local reset MUST create one confirmed account from the
  email and password in the local settings file, through the local Supabase only. It MUST skip
  the account, without failing, when the settings file names none, and MUST NOT fail when the
  account already exists. The email and password MUST NOT be in the repository or in any
  migration.

**Docs**

- **FR-007**: The developer docs MUST describe the local setup without a seed step, say that the
  season comes from a migration, and say how to have the reset create the local account.

### Key Entities

- **Season**: the 2026 regular season, the only one in every environment after this feature.
- **Game**: one of the 256 scheduled regular-season games, each with a fixed id, week and pair of
  teams.
- **Standings row**: one per team for the season, starting at zero, updated as games finish.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: One reset command leaves the local game at week 1 of 2026, with 256 games and 32
  standings rows, and no other step.
- **SC-002**: After the first deployment following the merge, the real project's season, games and
  standings match a local reset's: same counts and the same game ids, weeks and teams.
- **SC-003**: Local, tests and the real project hold no season other than 2026.
- **SC-004**: The whole test suite passes with no seeder code left in the repository.
- **SC-005**: Generating the season's migration twice with the same seed gives identical files.
- **SC-006**: After a reset, the developer signs in with the account from the local settings file
  without signing up.

## Assumptions

- The real project's season, game and standings tables are empty: RED-5's migration created them on
  2026-10-08, and no game server runs against the real project yet (RED-18), so nothing writes to
  them.
- The season keeps the seed's current values: id `season-2026`, name "2026 NFL Season", 18 weeks,
  2026-09-07 to 2027-02-09.
- Screens about past seasons already handle having none; the plan confirms it.
- The local database is rebuilt by the reset, so no local data is migrated.
