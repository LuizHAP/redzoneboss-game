# Feature Specification: Where the Game's Server Runs in Production

**Linear**: RED-18 (https://linear.app/redzonegame/issue/RED-18/decidir-onde-o-express-roda-em-producao)

**Feature Branch**: `lpansarini/red-18-decidir-onde-o-express-roda-em-producao`

**Created**: 2026-10-16

**Status**: Draft

**Input**: User description: "Linear RED-18, started on 2026-10-16 at main 12f9e854. The owner wants
a closed beta for marketing contacts and, from the start, a setup that scales to many players, not a
temporary host. Owner's decision: bring the backend into the Next.js app and run everything in Next
with Supabase."

## Original Issue

**RED-18: Decidir onde o Express roda em produção**

Team RedzoneGame · project Modo Carreira · milestone Fase 5 · Social · no labels · no priority ·
created 2026-10-06 · no comments · blocks RED-19 and RED-20 · related to RED-6, RED-45, RED-46,
RED-52 and RED-53.

> ## Contexto
>
> As migrations chegam ao Supabase real pelo CI da main (RED-6). Para jogar pelo navegador fora da
> sua máquina, o servidor do jogo também precisa estar no ar. Ele é o Express com o motor de
> simulação e os workers em memória que jogam as partidas de fundo. Hoje o CI não faz deploy de
> nada, nem do backend nem do frontend.
>
> ## A decidir
>
> - Onde o Express roda. Ele precisa de um processo sempre ligado por causa dos workers em memória, o
>   que descarta funções serverless sem estado.
> - Onde o frontend é servido e qual a URL de produção.
> - Como o deploy acontece no merge da main, na ordem certa em relação às migrations.
>
> ## Pronto quando
>
> A decisão está registrada aqui, com uma issue para montar o deploy.

## Clarifications

### Session 2026-10-16 (owner's decisions and facts found at main 12f9e854)

- **Why now:** the owner wants to let a few marketing contacts into the game (accounts the owner
  creates, then the `game` flag turned on). Checking what that takes found four blockers: the
  backend runs nowhere outside the owner's machine; every account shares one season and one
  current week (RED-11); the backend trusts the user id in the URL (RED-53); the `game` flag opens
  `/play`, the site's button and public sign-up to everyone at once.
- **Owner's direction:** "qual o melhor jeito pensando no futuro com bastante acesso?", then "talvez
  até trazer o backend para o lado do nextjs e executar tudo no nextjs mesmo com o supabase". Asked
  to confirm that this replaces the NestJS plan (project P-RED-3, RED-7 and RED-27 to RED-32) and
  that a temporary always-on host is dropped, the owner answered "pode fazer, por enquanto não
  compensa".
- **Server Components, not an API (same day, after the first draft):** the first draft put the
  game's server behind REST route handlers under `/play/api/`. The owner: "na verdade, eu não queria
  fazer via api, eu queria fazer via server componentes, já que o nextjs já tem essa opção. Acho que
  da mais autonomia pra criar funções específicas, ou organização melhor". So the game reads its data
  in Server Components and changes it through Server Actions; no public API is designed.
- **Why the Express cannot just be moved:** the game keeps its state in the server's memory between
  requests: the live game (`liveGameService.ts`, a map of games), the week's other games
  (`workerOrchestrationService.ts`, a map of workers each ticking on a timer), the per-game lock
  (`gameLock.ts`) and the plays in flight (`inFlightPlays.ts`). A serverless function is suspended
  between requests and may run as several instances, so that state would be lost on any instance
  change, which is RED-49 and RED-71 on every request. On an always-on host the same design caps
  the game at one process: no second copy can share the load, and every deploy ends the games in
  progress.
- **What moves easily:** the engine (`packages/backend/src/simulation`, about 9,000 lines) is pure
  TypeScript with a seeded RNG; each game's seed already comes from its id
  (`liveGameWorkerFactory.ts`, `seedFromGameId`).
- **Size of the move:** about 25,000 lines without tests (controllers 6,000, services 11,000,
  engine 9,000, database 4,400), about 100 routes in 14 route files; the game calls about 45 of them
  (franchises, stadiums, standings, schedule, games, simulation, users and onboarding, rosters,
  health).
- **What already exists:** the site and the game are one Next app (`packages/website`) on Vercel at
  redzoneboss.com, published by CI's "Publish site" job after a green main and after Supabase
  reports the production migration (RED-58). The site already serves its own API routes
  (`app/api/signup`, `app/api/partners`).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - One recorded answer for where the game's server runs (Priority: P1)

The owner reads this spec and finds the answer to each of the issue's three questions: where the
game's server logic runs in production, where the game is served and at which address, and how a
merge into main reaches production in the right order with the migrations. Every later issue builds
toward that one target.

**Why this priority**: it is what the issue asks for, and every delivery after it depends on it.

**Independent Test**: read the spec and the plan; each of the three questions has one answer, and
the answer explains why the in-memory design cannot stay.

**Acceptance Scenarios**:

1. **Given** the spec, **When** the owner looks for where the game's server logic runs in
   production, **Then** the answer is: inside the site's app, on the platform that already serves
   redzoneboss.com, with no separate server.
2. **Given** the spec, **When** the owner looks for the production address of the game, **Then**
   the answer is redzoneboss.com/play, with the game's server calls on the same domain.
3. **Given** the spec, **When** the owner looks for the deploy order, **Then** the answer names the
   existing publish step and why the schema always reaches production before the code that uses
   it.

---

### User Story 2 - The road to the closed beta, in Linear (Priority: P1)

The owner opens the Linear backlog and finds one issue per delivery between today and turning the
`game` flag on for the testers, in order, each with what "done" means. The issues of the replaced
NestJS plan are no longer in the backlog as future work.

**Why this priority**: the issue's "done" is "the decision recorded, with an issue to set up the
deploy"; without the issues the decision does not turn into work.

**Independent Test**: list the backlog; every delivery below has an issue that names its
predecessors, and no open issue still plans work on a NestJS API.

**Acceptance Scenarios**:

1. **Given** the backlog after this issue, **When** the owner filters for the beta, **Then** these
   issues exist in this order: the game without in-memory state; the game's server moved into the
   site's app as Server Components and Server Actions, by domain, with the caller taken from the
   session; then one career per user
   (RED-11) followed by invite-only access with product analytics in the game, while the separate
   server's removal (RED-32) runs beside them without holding the beta.
2. **Given** the NestJS issues (RED-7, RED-27 to RED-31), **When** the owner opens them, **Then**
   each is closed as replaced, pointing to this spec.
3. **Given** RED-52 (spike), RED-53 (auth), RED-49 (week's games lost on restart) and RED-36
   (resume), **When** the owner opens them, **Then** each points to the delivery that covers it.

---

### User Story 3 - What players must get from the deliveries (Priority: P2)

A tester plays a whole game on redzoneboss.com while the owner publishes a new version, others play
at the same time, and the tester comes back the next day to the same snap. These are the targets
each delivery issue carries, so the beta is built to them rather than to one machine's limits.

**Why this priority**: it is what "scalable" means for this game; the deliveries are checked against
it, but this issue itself builds none of it.

**Independent Test**: every target below appears as a "done when" in at least one delivery issue.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** a new version is published, **Then** the next snap plays
   on from where it was, with no play lost, repeated or reset.
2. **Given** many players in their own games at once, **When** they snap, **Then** no single
   machine holds their games, and adding players needs no change to the game.
3. **Given** a player signed in, **When** the game's server is called, **Then** it acts only for that
   player, whatever id the request carries.
4. **Given** a game and its seed, **When** it is played again from the same seed and the same
   decisions, **Then** the plays are the same (constitution principle IV).

### Edge Cases

- Two snaps of the same game arrive at once (a double tap, two tabs): exactly one play is made; the
  other waits for it or is refused, never a second play from the same state (the RED-63 trap).
- A player closes the tab mid-game and returns later: the game opens at the same snap (RED-36),
  never reset to kickoff (RED-71).
- The week's other games: their results are fixed when the week's first game kicks off, so they do
  not depend on which server instance answered or on when the player stops.
- A new migration reaches the real project before the site that uses it (the Supabase integration
  deploys on push, the site publishes after CI): the running site must keep working on the new
  schema, which is the constitution's two-release rule for removals.
- Many short-lived server instances each open database connections: the connection limit of the
  database plan must not be reached by the number of instances.
- A new version is published while a player is mid-game: the page still calls the previous
  deployment's server functions, which the new one does not know; the game must recover on its own
  (reopen at the same snap) instead of pausing for good.
- The owner's machine during the move: the separate server keeps running locally until its removal
  delivery, and each delivery leaves the game playable there.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The spec MUST record the answer to "where does the game's server run in production":
  inside the site's Next app (`packages/website`) on the Vercel project that serves redzoneboss.com;
  the Express server never runs in production.
- **FR-002**: The spec MUST record the production address and how the screens reach the server:
  the game stays at redzoneboss.com/play; its pages read their data in Server Components and change
  it through Server Actions, both served by the same app on the same domain, with no public REST
  API and no cross-origin setup.
- **FR-003**: The spec MUST record the deploy order: the database schema reaches production through
  the Supabase GitHub integration on the push to main, and the site (with the game's server inside)
  publishes only after every CI check and Supabase's report are green, through the existing
  "Publish site" job; no new pipeline is added.
- **FR-004**: The spec and plan MUST record the target design that makes the game's server hold no
  game in memory between requests: the live game's state saved with each play, one play at a time
  per game guarded by the database, each play's randomness derived from the game's seed and the
  play's number, the week's other games played in full from their seeds when the week starts and
  shown up to the live game's clock, the engine as its own package, the caller taken from the
  signed-in session in one data-access layer, and an open game surviving a new deployment even when
  its page holds functions of the old one.
- **FR-005**: The plan MUST record why the in-memory design was rejected and why the temporary
  always-on host was dropped, with the facts from the code.
- **FR-006**: A Linear issue MUST exist for each delivery, each with its "done when", its links to
  the issues it covers and its predecessor as "blocked by":
  1. the game without in-memory state, built first inside the current server where its tests live
     (covers RED-52's goal, RED-49 and RED-36);
  2. the game's server moved into the site's app as Server Components (reads) and Server Actions
     (changes), domain by domain, with the caller taken from the session (covers RED-53); blocked
     by 1;
  3. one career per user (RED-11, kept and linked); blocked by 2;
  4. the separate server removed (RED-32, rewritten for this target); blocked by 2 only, because
     after 2 no screen calls the separate server and its removal is cleanup the beta does not need;
  5. invite-only access to the game and product analytics in the game, after which the owner turns
     the `game` flag on; blocked by 3.
- **FR-007**: The NestJS plan's issues (RED-7, RED-27, RED-28, RED-29, RED-30, RED-31) MUST be
  closed as replaced, each with a comment pointing to this spec; RED-52 and RED-53 MUST point to the
  delivery that absorbs them.
- **FR-008**: `CLAUDE.md` MUST say, where it describes the backend, that the Express server runs
  only on the developer's machine and that the production target is the one in this spec. No
  project document describes the NestJS target today (checked at 12f9e854), so nothing else changes.
- **FR-009**: No product code changes in this issue.

### Key Entities

- **Live game state**: everything needed to make a game's next play: score, quarter, clock, down
  and distance, ball spot, possession, timeouts, the play count and which team receives the second
  half; saved with every play and read back by the next one.
- **Week's other games**: each one played in full from its seed when the week starts, with each
  play's moment on the game clock, so the screen shows them up to the live game's clock.
- **Delivery issue**: a Linear issue for one step on the road to the beta, with its predecessors,
  what it covers and its "done when".

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Each of the issue's three questions has exactly one recorded answer in this spec.
- **SC-002**: 5 delivery issues exist in Linear, each but the first naming its predecessor, and every target of
  SC-005 to SC-008 is a "done when" of at least one of them.
- **SC-003**: 0 open Linear issues still plan work on a NestJS API.
- **SC-004**: 0 lines of product code change in this issue's pull request.

Targets the deliveries carry (checked there, not here):

- **SC-005**: A game in progress survives a new version being published: 0 plays lost, repeated or
  reset across the publish.
- **SC-006**: The number of players at once is limited by the database plan, not by one machine:
  two copies of the game's server answer snaps of the same game in turn with no error.
- **SC-007**: 95% of snaps answer in under 1 second in production (today a snap may take up to its
  15-second timeout before the game pauses).
- **SC-008**: A request that names another player's id changes nothing of that player's data.

## Assumptions

- The beta stays on the current Vercel plan; when the game starts charging, the site moves to a
  plan that allows commercial use, since the free plan does not.
- The beta stays on the current Supabase plan; RED-11 decides how much of each career's plays is
  kept, since one career per user multiplies the stored plays.
- The game's address stays redzoneboss.com/play (RED-46, RED-56).
- Development and tests keep running only against the local Supabase (constitution principle V).
- The owner turns the `game` flag on only after delivery 5; nothing in this issue changes who can
  reach `/play`.
- A temporary always-on host for the current server may come back if the owner later wants testers
  before the deliveries end; it is not planned.
