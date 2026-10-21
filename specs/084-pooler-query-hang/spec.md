# Feature Specification: Game Reads That Never Answer Behind the Supabase Pooler

**Linear**: RED-84 (https://linear.app/redzonegame/issue/RED-84/jogo-em-producao-trava-nas-consultas-ao-banco-pelo-pooler-do-supabase)

**Feature Branch**: `lpansarini/red-84-jogo-em-producao-trava-nas-consultas-ao-banco-pelo-pooler-do`

**Created**: 2026-10-21

**Status**: Draft

**Input**: User description: "Linear RED-84, filed on 2026-10-21 after the first night with the
game open in production (2026-10-20). The owner asked for the fix ("pode corrigir") once the cause
was reproduced on a local Supabase with the pooler on."

## Original Issue

**RED-84: Jogo em produção trava nas consultas ao banco pelo pooler do Supabase**

Team RedzoneGame · no project · no milestone · label Bug · priority Urgent · created 2026-10-21 ·
no comments.

> Com a flag `game` ligada em produção (20/10/2026, deploy website-kn6jadlyv, funções em cle1), as
> páginas do jogo travam: requisições ficam paradas até o limite de 300 s da Vercel, sem nenhum log
> no Postgres, e uma morreu com `57014 canceling statement due to statement timeout` (digest
> 718151180, "Application error: a server-side exception"). Em `/play/franchise`, escolher um time
> nunca responde. A flag foi desligada de novo na mesma noite.
>
> ## Causa (reproduzida)
>
> O `postgres.js` (3.4.9) espera a resposta antes da próxima consulta só quando ela tem parâmetros.
> Uma consulta sem parâmetros (por exemplo `listFranchises`) vai em pipeline com outra na mesma
> conexão, e o Supavisor no transaction mode (porta 6543, o `DATABASE_URL` de produção) nunca
> responde. A tela de franquia com um time escolhido dispara `listFranchises`, `getFranchise` e
> `getFranchiseRoster` ao mesmo tempo na conexão única (`max: 1`).
>
> Reproduzido num Supabase local com o pooler ligado (Supavisor 2.9.12), com as opções de
> `POOLER_OPTIONS`:
>
> - opções atuais: trava já na primeira rodada de 3 consultas simultâneas
> - direto no Postgres: 20 rodadas de 0 a 2 ms
> - `max: 3` com 6 simultâneas: trava
> - `max_pipeline: 1`: trava (ainda deixa duas consultas no ar)
> - `max_pipeline: 0`: passa em todos os casos
>
> Local e testes nunca mostram o problema porque falam direto com o Postgres (Supabase local sem
> pooler, PGlite).
>
> ## O que fazer
>
> - `max_pipeline: 0` nas opções da conexão do jogo
>   (`packages/website/game/server/db/database.ts`).
> - Um teste que reproduza a falha atrás de um Supavisor, já que PGlite não tem pooler.
>
> Descartado no diagnóstico: locks (`pg_stat_activity` vazio), `statement_timeout` dos papéis
> (`postgres` não tem), porta ou host do `DATABASE_URL`, rede.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every game page answers in production (Priority: P1)

A signed-in player opens the game in production, picks a franchise, and moves between the
game's screens. Each page answers, whatever number of reads it makes at once, instead of
staying blank until the hosting platform gives up five minutes later.

**Why this priority**: with the game open, the first player stuck on a blank page; the owner had
to close the game again. Nothing else in the game can be released until its pages answer.

**Independent Test**: run the game's database connection against a database reached through a
transaction pooler, make the reads the franchise screen makes with a team chosen, all at once,
many times over, and check that every round answers within seconds.

**Acceptance Scenarios**:

1. **Given** a signed-in player without a franchise on `/play/franchise`, **When** they choose a
   team, **Then** the team's details and roster appear within the time any other page takes.
2. **Given** the game's connection behind the transaction pooler, **When** a page makes several
   reads at once, some without any filter value (the list of every team), **Then** every read
   answers and the page renders.
3. **Given** the same reads on a direct database connection (local development, tests), **When**
   they run, **Then** they answer as they did before the fix.

---

### User Story 2 - The failure cannot come back unnoticed (Priority: P2)

A developer changing the game's database connection later runs the test suite and learns at once
if the connection again sends a second query before the first one answered, the condition that
hangs behind the pooler.

**Why this priority**: local development and the test database never go through a pooler, so the
bug was invisible until production; without a test it returns silently.

**Independent Test**: remove the fix and run the new test; it fails on the same condition that hung
production. Put the fix back; it passes.

**Acceptance Scenarios**:

1. **Given** the fix reverted, **When** the test suite runs, **Then** the new test fails, naming
   the queries that were in flight together.
2. **Given** the fix applied, **When** the test suite runs, **Then** the new test passes, with no
   Docker and no network.

### Edge Cases

- A page makes more reads at once than the connection allows: they wait their turn and all answer.
- A read that fails (a database error) must not leave the reads queued behind it waiting forever.
- Writes in a transaction (a live game's snap) keep running in order on the same connection.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The game's database connection MUST never have more than one query in flight on a
  connection; a query starts only after the previous one on that connection answered.
- **FR-002**: Every read a game page makes at once MUST answer when the database is reached
  through the Supabase transaction pooler, including reads without any filter value.
- **FR-003**: The game's behavior on a direct database connection (local Supabase, PGlite tests)
  MUST stay the same.
- **FR-004**: A test MUST reproduce the failure condition (two queries in flight on one connection)
  as part of `yarn test`, fail with the fix reverted and pass with it applied, without Docker.
- **FR-005**: The fix MUST be checked once against a real transaction pooler (a local Supabase with
  the pooler on), with the franchise screen's reads made at once, before the PR is opened.
- **FR-006**: Transactions (every live snap, the kickoff, a finished game) MUST keep working on the
  connection that sends one query at a time; a test reproduces the failure and a whole live game is
  played through the real pooler before the PR (added 2026-10-21, after the first fix broke every
  live snap in production: research D5).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Behind a transaction pooler, 30 consecutive rounds of the franchise screen's reads
  made at once, and 30 rounds of 10 reads at once, all answer, each round in under 1 second.
- **SC-002**: With the game open in production again, choosing a team on `/play/franchise` shows
  the team within 2 seconds, and no game request reaches the platform's 300-second limit.
- **SC-003**: The new test fails with the fix reverted and passes with it applied.

## Assumptions

- Only the game's connection in the site (`packages/website`) reaches production through the
  pooler. The Express backend runs only on the developer's machine against the local database and
  is out of scope.
- Sending one query at a time per connection costs at most a few milliseconds per extra read on a
  page, since each function instance already holds one connection; no page needs more parallelism
  than that to answer in time.
- The `statement timeout` seen once (digest 718151180) is a consequence of the same hang, not a
  separate problem; it is checked again when the game reopens (SC-002).
- Turning the `game` flag back on in production stays the owner's call after the merge and deploy.
