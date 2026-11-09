# Feature Specification: Simulation calibration in the database

**Linear**: RED-33 (https://linear.app/redzonegame/issue/RED-33/levar-a-calibragem-da-simulacao-para-o-banco)

**Feature Branch**: `lpansarini/red-33-levar-a-calibragem-da-simulacao-para-o`

**Created**: 2026-11-08

**Status**: Draft

**Input**: User description: "RED-33: Levar a calibragem da simulação para o banco."

## Original Issue

**RED-33: Levar a calibragem da simulação para o banco**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · created 2026-10-06 ·
no comments.

> ## Contexto
>
> Decisão de 2026-10-06: as regras da liga vão para o banco na RED-5, e a calibragem da simulação
> fica para esta issue. São cerca de 115 constantes em
> `packages/shared/src/constants/nfl.constants.ts`: pontos por jogo, jardas por jogada, taxas de
> passe completo por profundidade, distribuição de jardas na corrida e outras. Elas são ajustadas
> contra os dados reais da NFL (nflverse) e testadas por faixas.
>
> ## Pontos de atenção
>
> - O motor lê essas constantes a cada jogada. No banco, elas precisam ser carregadas uma vez por
>   jogo (ou por temporada) e passadas ao motor, sem ir ao banco a cada jogada.
> - A simulação precisa continuar determinística: mesma semente e mesma calibragem, mesmo jogo.
> - Os testes por faixa usam a calibragem padrão. Uma calibragem alterada no banco não pode quebrar
>   a suíte.
>
> ## Pronto quando
>
> - A calibragem vem do banco, com os valores de hoje entregues por migration.
> - Mudar um valor no banco muda a simulação dos próximos jogos.
> - Os testes de realismo continuam passando com os valores padrão.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The simulation plays by the calibration in the database (Priority: P1)

The numbers that make the simulation play like the NFL (points, yards, completion rates, fumble and
sack rates, timing and the rest) live in the database, delivered by a migration with the values the
game uses today. A game is simulated with the calibration it finds there, and plays exactly as it
played before the move.

**Why this priority**: it is the move itself. Nothing else matters if a game plays differently the day
the numbers change places.

**Independent Test**: simulate the seeded games the suite already pins (the live game snapshot, the
instant games, the whole-game checks) with the calibration read from a database built from the
migrations: every play is the same as before this change.

**Acceptance Scenarios**:

1. **Given** a database built from the migrations, **When** a game is simulated with a seed, **Then**
   it plays play for play as the same seed played before the calibration moved.
2. **Given** a calibration row that holds every value of today's calibration, **When** the game
   loads it, **Then** the game reads each value from that row and from nowhere else.
3. **Given** the real project, **When** the migration reaches it, **Then** the game running the
   previous release keeps working until the new release is deployed.

---

### User Story 2 - A changed value changes the next games (Priority: P2)

The owner changes one value in the database (for example the completion rate of deep passes) and the
games that start afterwards play with it. A game already in progress keeps the calibration it
started with.

**Why this priority**: it is the reason to move the numbers: tuning the game without a release.

**Independent Test**: change a rate in the database, simulate a large seeded sample before and after,
and see the statistic move the way the rate did; a game started before the change finishes as it
would have.

**Acceptance Scenarios**:

1. **Given** a calibration value changed in the database, **When** a game starts afterwards, **Then**
   it plays with the new value.
2. **Given** a game in progress, **When** the value is changed, **Then** that game keeps playing with
   the value it started with.
3. **Given** the same seed and the same calibration, **When** a game is simulated twice, **Then** the
   two games are identical.

---

### User Story 3 - The tests keep the default calibration (Priority: P2)

The realism tests assert NFL bands on the default calibration. They do not read the database's
current values, so tuning the database never breaks the suite, and the suite never depends on what a
developer's local database holds.

**Why this priority**: a suite that fails when the owner tunes a number makes tuning a risk.

**Independent Test**: change a value in a local database and run the whole suite: it passes the same
as before.

**Acceptance Scenarios**:

1. **Given** a database whose calibration was changed, **When** the test suite runs, **Then** every
   realism test still asserts against the default calibration and passes.
2. **Given** a test that needs another calibration, **When** it hands one to the engine, **Then** the
   engine uses it and no other test sees it.

---

### Edge Cases

- A value in the database is missing, or not a number, or outside what makes sense (a rate below 0 or
  above 1, a negative yardage): the game must not start with a broken calibration, and the problem
  must be visible to the owner.
- The calibration row is missing entirely (a database before the migration, a local reset): the game
  plays with the default calibration, never fails.
- The owner changes a value while games are being simulated: each game uses one calibration from
  its first play to its last.
- The previous release runs on the new schema until the deploy: it must keep playing with its own
  built-in numbers and not break on the new table.
- A background game, a live game and an instant game are all simulated: all three use the same
  calibration the same way.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The simulation's calibration (every constant of `nfl.constants.ts` that tunes how a game
  plays) MUST be stored in the database, with the values the game uses today delivered by a migration.
- **FR-002**: A game MUST load the calibration once, when it starts, and the engine MUST receive it
  from the caller; the engine MUST NOT read the database, and no play may cause a database read.
- **FR-003**: A game MUST use one calibration from its first play to its last, even if the database
  changes while it runs.
- **FR-004**: A game that starts after a value changed MUST play with the new value.
- **FR-005**: With the default calibration, a seeded game MUST play exactly as it played before this
  change (same plays, same score), and the same seed with the same calibration MUST always give the
  same game.
- **FR-006**: The engine and the tests MUST have a default calibration in code, equal to the values
  the migration delivers, and a test MUST fail if the two ever differ.
- **FR-007**: A calibration with a missing, non-numeric or out-of-range value MUST NOT start a game
  with it: the game MUST fall back to the default calibration and the problem MUST be recorded where
  the owner can see it.
- **FR-008**: A missing calibration MUST play with the default calibration.
- **FR-009**: The realism and rule tests MUST run on the default calibration, whatever the database
  holds.
- **FR-010**: The migration MUST NOT break the running release: the new storage is added without
  changing or removing anything the previous release reads.
- **FR-011**: The live, background and instant simulations MUST all load and apply the calibration the
  same way.
- **FR-012**: Every constant moved MUST keep its meaning, its unit and its name in the owner's view,
  so the owner can find the value that tunes a behavior.

### Key Entities _(include if feature involves data)_

- **Calibration**: the full set of tuning numbers of the simulation, grouped as today (scoring,
  yardage, completion rates, runs, big plays, scrambles, two-point tries, field goals, punts,
  kickoffs, turnovers, sacks, overtime, timing, timeouts, red zone, fumbles, returns, fourth down).
  One calibration is in force for the games that start now.
- **Default calibration**: the same numbers held in code, used by tests, as the fallback, and as the
  value the migration delivers.

## Measurement _(mandatory)_

None. This feature moves numbers the game already uses and changes nothing a player does or sees; the
existing game events already count the games played. A tuning change is visible in the database's own
history and in the realism checks.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: With the default calibration, every seeded game the suite pins plays play for play as it
  did before this change.
- **SC-002**: Changing one value in the database moves the matching statistic over a large seeded
  sample, in the direction of the change, for the games that start afterwards.
- **SC-003**: A game started before a change finishes with the calibration it started with, in every
  game of a sample where the change lands mid-game.
- **SC-004**: The whole test suite passes with a database whose calibration was changed.
- **SC-005**: A play causes no database read: the number of calibration reads of a game is one,
  whatever its number of plays.
- **SC-006**: A broken or missing calibration never stops a game from starting.

## Assumptions

- The owner changes the values in Supabase Studio or with SQL; an admin screen to edit them is out of
  scope.
- One calibration is in force at a time for the whole league; a calibration per season or per career
  is out of scope.
- "Loaded once per game" is the unit chosen: each game, background, live or instant, loads at its
  start. A season-wide load is a later optimization if the read ever matters.
- The default calibration in code stays the source for tests and fallback, and the migration copies
  it; changing a default means changing code and a new migration.
- No value changes in this issue: the move is a pure relocation, proven by the seeded games not
  moving.
- Not every constant of the file is a tuning number (some are rules of the sport, such as the points
  of a touchdown); the plan lists which constants move and which stay in code, and the owner sees
  that list before it is built.
- Out of scope: any new tuning of the simulation, and the changes RED-79 makes to returns, blocks and
  pass sides (their numbers join the calibration when both are merged).
