# Feature Specification: The Game Without State in the Server's Memory

**Linear**: RED-81 (https://linear.app/redzonegame/issue/RED-81/jogo-sem-estado-em-memoria-estado-da-partida-no-banco-a-cada-snap)

**Feature Branch**: `lpansarini/red-81-jogo-sem-estado-em-memoria-estado-da-partida-no-banco-a-cada`

**Created**: 2026-10-16

**Status**: Draft

**Input**: User description: "Linear RED-81, started on 2026-10-16 right after RED-18 merged (PR #40,
3ce3ac63). The first delivery on the road to the closed beta that RED-18 laid out
(`specs/018-backend-in-production`, research D4–D6, D12, D13)."

## Original Issue

**RED-81: Jogo sem estado em memória: estado da partida no banco a cada snap**

Team RedzoneGame · project Modo Carreira · no milestone · no labels · no priority · created
2026-10-16 · no comments · blocks RED-82 · related to RED-36, RED-49, RED-52, RED-63, RED-71 (and
RED-27, RED-31, canceled).

> ## Contexto
>
> Decisão da RED-18 (`specs/018-backend-in-production`, research D1): o servidor do jogo vai para
> dentro do app Next na Vercel, e o Express não roda em produção. Isso só funciona se nenhum jogo
> morar na memória do servidor entre requisições, porque a função da Vercel é suspensa entre
> requisições e pode rodar em várias instâncias.
>
> Hoje quatro coisas moram na memória do Express:
>
> - `liveGameService.ts`: o mapa `liveGames` com o jogo ao vivo;
> - `workerOrchestrationService.ts`: os mapas `workers` e `weekSims`, com um `setInterval` por jogo
>   de fundo;
> - `gameLock.ts`: a trava por jogo;
> - `inFlightPlays.ts`: os lances em andamento.
>
> Esta é a primeira entrega do caminho para o beta fechado. Ela acontece ainda no Express, onde
> estão os testes; a entrega seguinte (RED-82) leva o servidor para o Next, como Server Components e
> Server Actions.
>
> ## Escopo
>
> - **Estado da partida no banco** (research D4, `data-model.md`). Cada snap trava a linha do jogo
>   (`select … for update`), lê o estado salvo, faz o lance, salva o lance e o estado novo na mesma
>   transação e responde. Elencos, modificadores, nomes e OVR são lidos do banco a cada requisição;
>   uma instância pode guardá-los como cache.
> - **Snap idempotente.** O `/play` recebe o número do lance que o cliente espera fazer. Um pedido
>   com um número já feito devolve o lance que já existe, sem fazer outro. Isso substitui o
>   `gameLock` e o `inFlightPlays` e segura o double snap da RED-63.
> - **Aleatoriedade por lance** (D5). O lance `n` usa um gerador com a seed do jogo
>   (`seedFromGameId`) combinada com `n`, e nada da posição do gerador é salvo. As sequências mudam
>   uma vez: testes de faixa da NFL seguem passando, e um teste que fixava uma sequência exata é
>   refixado com o motivo no commit.
> - **Outros jogos da semana sem timer** (D6). Quando o jogo do usuário começa, os outros jogos da
>   semana são jogados inteiros com a seed, pelo caminho instantâneo do motor, e cada lance é salvo
>   com o momento no relógio. A resposta de cada snap mostra esses jogos até o relógio do jogo ao
>   vivo. O resultado entra na classificação quando a semana termina, como hoje.
> - **Abrir um jogo continua de onde parou.** Um jogo em andamento abre no mesmo snap; um terminado
>   abre como terminado. Sai o `POST /schedule/game/:id/reset`, que é a causa da RED-71.
> - **Saem as rotas de timer da semana** (`start-`, `pause-`, `stop-` e
>   `resume-background-simulation`) e a `accelerate-background-simulation`, que o
>   `finishBackgroundGames` chama para terminar os outros jogos antes de avançar a semana: com os
>   jogos já jogados no início da semana, avançar só fecha a semana.
>
> ## Pronto quando
>
> - Reiniciar o backend no meio de uma partida não perde, repete nem zera nenhum lance: o snap
>   seguinte continua de onde estava (SC-005 da spec 018).
> - Dois pedidos do mesmo snap ao mesmo tempo fazem um lance só (teste).
> - A mesma seed com as mesmas decisões dá os mesmos lances (teste).
> - O tempo para jogar os 15 jogos da semana numa requisição está medido e registrado na spec. Se não
>   couber com folga no limite de uma função da Vercel, cada jogo é jogado na primeira requisição que
>   precisar dele.
> - Cada parte nova tem teste que falha sem ela, e o `yarn test` está verde.
>
> ## Relações
>
> Cobre a meta da RED-52 (spike) e resolve a RED-49 e a RED-36. A RED-82 depende desta.

## Clarifications

### Session 2026-10-16 (facts read at main 3ce3ac63)

Two read-only surveys of the live game and of the week's other games, before planning.

- **Nothing about a live game can be rebuilt today.** The worker (`liveGameWorkerFactory.ts:57-91`)
  copies only the score, quarter, clock and status from the game row and hard-codes down 1, distance
  10, ball on the 20, possession home and play count 0. The live path never writes possession, down,
  distance, spot, timeouts, the clock-running flag, the second-half receiver, per-quarter scores,
  overtime state or the play count (`backgroundGameSimulationFacade.ts:1403-1413`). The play insert,
  its follow-ups and the game update are separate statements, not one transaction.
- **What a restart does today:** the next snap builds a fresh worker, inserts a second opening
  kickoff, continues with possession home and three timeouts each, pours the uncredited points into
  the current quarter, skips overtime rules, and answers with an empty week scoreboard. Reopening an
  in-progress game posts the reset (`engineActions.ts:115-118`); during an advance,
  `replayOrphanedGames` wipes and re-simulates every in-progress game it does not hold in memory,
  the player's own game included.
- **Randomness has more state than one generator:** one Mulberry32 generator per worker whose
  position moves with every draw; the play generator seeds four salted sub-streams (penalty, fumble,
  defender, return) from that position on its first play (`playGenerator.ts:200-246`); the game's
  conditions (weather) are drawn from the game's generator when the players load
  (`backgroundGameSimulationFacade.ts:1662`) and never stored. When the rosters fail to load, the
  game silently falls back to `Math.random` rules. No test pins an exact live sequence; tests
  compare two runs of the same seed or spy on `worker.rng`.
- **A snap is more than one play:** the play count counts snaps; kickoffs, extra points and
  two-point tries ride along as follow-ups in the same request.
- **The client** sends `{playType, tacticalDecision}` with no play number
  (`executeBackendPlay.ts:66-71`), gives up after 15 s and its "Try again" re-sends the same body,
  while the server may still finish the first request: today a retry after a timeout can make two
  plays.
- **The week's other games** start when the live page loads (start, then pause, from the client,
  `useGameEngine.ts:226-255`), move only through `syncBackgroundGames` after each live snap (up to
  the live game's elapsed time, at most one play past it), and live in memory; their scoreboard in
  each snap answer is read from memory (`getWeekScoreboard`). Each background play writes its `plays`
  rows and the game row; a game's result counts in the standings when that game finishes
  (`finalizeGame`), and the week's end only recomputes team records.
- **The instant path cannot replay those games as they are.** `simulateGameQuick` seeds from
  `Date.now()`, saves only simplified scoring plays, and runs a different drive and clock machine than
  the live and background path, so the same seed would not give the same game there. RED-18's D6
  ("played in full by the instant path") is refined here: the week's other games are decided by the
  same path that plays them today, and the plan chooses how.
- **Timing known so far:** the engine alone plays a whole game in about 1 ms with mock rosters
  (`matchEngine.test.ts:298-300`); nothing measures a game written to the database. The RED-77 run
  measured live snaps at a 261 ms median.

### Measured 2026-10-17 (FR-014, SC-006)

On the owner's local stack run from this branch (Express and the local Supabase Postgres, one
machine), `measure:live-game` played the Bengals' week 3 game from kickoff to final the way the page
does:

- **The kickoff, which also decides the week's 15 other games:** 489 ms.
- **The snaps:** 141, median 21 ms, 95th percentile 27 ms, max 105 ms; 141 of 141 under 1 second.
- **Seen from the game page in Chrome** (the week 1 game, 27 snaps timed by the page's own fetch):
  34 to 149 ms each.

These are the local numbers: every request goes to a database on the same machine. On Vercel each
of a snap's roughly 40 statements crosses to Supabase through the pooler, so the function must run
in the database's region (RED-82, RED-83).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A game survives the server going away (Priority: P1)

A player is mid-game. The server restarts, or the next snap lands on another server instance. The
next snap continues from exactly where the game was: same score, clock, down and distance, spot,
possession, timeouts and quarter scores, no second kickoff, nothing lost or played twice.

**Why this priority**: it is the condition for the game's server to run on Vercel (RED-18 D1) and
for any deploy not to end the games in progress.

**Independent Test**: play part of a game, drop everything the server holds in memory, play on;
compare with the same game played without the drop.

**Acceptance Scenarios**:

1. **Given** a game at any snap, **When** the server's memory is dropped before the next snap,
   **Then** the next snap starts from the saved situation and the play-by-play has no gap, no
   repeated play and no second kickoff.
2. **Given** a game in overtime, a quarter's end or a two-minute warning, **When** the memory is
   dropped, **Then** the rules in force (overtime possession, timeouts left, the clock running or
   stopped) carry on.
3. **Given** two runs of a game with the same seed and the same decisions, one with memory dropped
   at several snaps, **When** both reach the end, **Then** their play-by-play is identical.

---

### User Story 2 - One snap, one play (Priority: P1)

The player taps twice, retries after a timeout, or has the game open in two tabs. Each snap the
player asks for is made once.

**Why this priority**: without the server's in-memory lock, nothing else stops two plays from the
same situation (RED-63's trap), and today's retry after a timeout already risks it.

**Independent Test**: send the same snap twice at once, and once more after the first answered.

**Acceptance Scenarios**:

1. **Given** a game waiting for its snap number n, **When** two requests for snap n arrive at once,
   **Then** one play is made and both answers carry that play.
2. **Given** snap n already made, **When** a request for snap n arrives again (a retry), **Then** it
   gets snap n's answer and no new play.
3. **Given** snap n not yet made, **When** a request names an older or a later snap, **Then** it is
   refused with the game's current snap number, and nothing is played.

---

### User Story 3 - Opening a game continues it (Priority: P1)

The player closes the tab mid-game and comes back later, or opens the game from the Central. The
game shows where it stopped: score, clock, situation, the play-by-play so far and the week's other
games at that clock. The next snap continues it. A finished game opens finished, as today.

**Why this priority**: it replaces the reset that restarts a game from kickoff (RED-36) and that
counts a finished game twice (RED-71's cause).

**Independent Test**: stop mid-game, reopen the page, check the screen against the saved game, snap.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** the player opens its page, **Then** the screen shows the
   saved score, clock, quarter, down and distance, spot, possession, timeouts, play-by-play and the
   week's games at that clock, and nothing is reset.
2. **Given** that reopened game, **When** the player snaps, **Then** the play continues the saved
   game.
3. **Given** a finished game, **When** its page opens, **Then** it shows the final as today and
   nothing on the server changes.

---

### User Story 4 - The week's other games without timers (Priority: P2)

While the player's game runs, the week's other games advance with its clock as today, but nothing
about them lives in a server's memory: after a restart the scoreboard shows the same scores at the
same clock, and when the week advances they finish from what was already decided. Each of them is
decided once and counts once.

**Why this priority**: the week's games are the other half of today's in-memory state (RED-49); they
follow the live game, so they come after it.

**Independent Test**: start a game, play some snaps, drop the memory, check the week's scoreboard,
finish the game, advance the week, check the standings.

**Acceptance Scenarios**:

1. **Given** the player's game at a clock, **When** a snap answers, **Then** each other game of the
   week shows its score, quarter, clock and last highlight at that clock, never more than one play
   past it.
2. **Given** the memory dropped mid-game, **When** the next snap answers, **Then** the other games
   show the same progress they had, continued.
3. **Given** the week advancing (after the player's game, or from the Central), **When** it
   advances, **Then** each other game ends with the result already decided for it, counts once in
   the standings, team stats and player stats, and nothing is simulated a second time.

---

### User Story 5 - The cost is known (Priority: P3)

The owner knows how long a snap takes now that it reads and saves everything, and how long deciding
the week's other games takes, before the server moves to Vercel functions (RED-82).

**Why this priority**: it decides whether the week's games fit in one request (RED-18 D6) and sets
the baseline for RED-83's production target.

**Independent Test**: the numbers are in the spec, measured on a whole local game.

**Acceptance Scenarios**:

1. **Given** a whole game played locally, **When** it ends, **Then** the median and the 95th
   percentile of the snap time, and the time to decide the week's other games, are recorded here.

### Edge Cases

- A snap request that times out on the client while the server still makes the play: the retry
  gets that play (US2), never a second one.
- The server dies in the middle of a snap: the play and the new situation are saved together or not
  at all, so the retry makes the play once.
- A game in progress from before this change has no saved situation: it starts over from kickoff
  once, as today's reset does; the launch database starts clean.
- The rosters fail to load: the snap fails and the game pauses with "Try again", instead of playing
  under unseeded rules.
- The opening kickoff asked for twice: made once, the second request gets the first's answer.
- Sim to End (FAST SIM) plays the rest one snap at a time under the same rules; a snap from another
  tab during it waits or is refused, never interleaved from the same situation.
- The player leaves mid-game and advances from the Central: refused while the player's game is in
  progress, as today.
- The player opens a live page but never kicks off, then advances from the Central: the week's
  games are decided and counted once, as today's instant path does for scheduled games.
- Two server processes answer alternate snaps of the same game: the game reads as if one did.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every snap MUST save the play, its follow-ups and the game's whole situation after it
  (score, per-quarter scores, quarter, clock, clock running, down, distance, spot, possession,
  timeouts, second-half receiver, overtime state, snap count, last highlight) together, all or
  nothing.
- **FR-002**: Every snap MUST start from the saved situation; no game data may be carried in a
  server's memory from one request to the next, except data any request can reload (rosters,
  names, ratings), kept only as a cache.
- **FR-003**: At most one snap of a game MUST run at a time across all server processes.
- **FR-004**: A snap request MUST name the snap number it asks for; a request for the snap already
  made MUST get that snap's answer without a new play; any other number MUST be refused with the
  game's current snap number.
- **FR-005**: The randomness of a snap and its follow-ups MUST derive only from the game's seed and
  the snap's number, and the game's conditions only from the game's seed, so the same seed and the
  same decisions give the same plays, restarts included.
- **FR-006**: A snap MUST fail rather than play under unseeded rules when the game's team data
  cannot load.
- **FR-007**: The opening kickoff MUST happen once per game, judged from the saved situation.
- **FR-008**: Opening a game in progress MUST show the saved situation, play-by-play and week
  scoreboard and continue it; the game reset MUST be removed, and a finished game MUST open finished
  with nothing changed.
- **FR-009**: Sim to End MUST play the rest under FR-001 to FR-005.
- **FR-010**: The week's other games MUST advance with the player's game's clock as today (never
  more than one play past it), from saved data only, and continue unchanged after a restart.
- **FR-011**: Each of the week's other games MUST be decided once from its seed; it MUST NOT be
  replayed or re-simulated, and the orphan replay MUST be removed.
- **FR-012**: Advancing the week MUST finish the week's other games from what was decided and then
  close the week, from both the post-game flow and the Central; the week timer routes (start, pause,
  stop, resume, accelerate) and the client's calls to them MUST be removed.
- **FR-013**: A game's result MUST count in the standings, team stats and player stats once, when the
  game ends, as today.
- **FR-014**: The median and 95th-percentile snap time over a whole local game, and the time to
  decide the week's other games, MUST be measured and recorded in this spec.
- **FR-015**: The tests that read the server's in-memory workers MUST check the saved data instead,
  and each new behavior MUST have a test that fails without it.

### Key Entities

- **Live game situation**: everything the next snap needs (FR-001), one per game, saved with every
  snap; the snap count is the number the next request must name.
- **Snap answer**: what a snap returned (the play, its follow-ups, the situation, the week's
  scoreboard), kept for the snap just made so a retry gets the same answer.
- **Decided game**: one of the week's other games, decided once, with each play's moment on the
  game clock, so its progress at any live clock is read, not computed again.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A whole game with the server's memory dropped before every tenth snap ends with a
  play-by-play identical to the same game, seed and decisions without the drops.
- **SC-002**: Of 100 duplicate snap requests (pairs at once, and retries after an answer), 100
  produce exactly one play each.
- **SC-003**: A game reopened 3 times mid-game shows the saved situation each time and continues;
  0 games are reset by opening them.
- **SC-004**: After a mid-game memory drop, 15 of 15 other games of the week show the same score at
  the same clock, and each counts once in the standings after the week advances.
- **SC-005**: Two server processes answering alternate snaps of the same game produce the same
  play-by-play as one process.
- **SC-006**: In a whole local game, 95% of snaps answer in under 1 second (the RED-77 baseline
  median was 261 ms), and the numbers of FR-014 are recorded.

## Assumptions

- The work stays in the Express server, where the live game's tests live; RED-82 moves it into the
  Next app.
- The launch starts from a clean database (owner, 2026-10-15), so no saved game is migrated; a local
  game left in progress restarts from kickoff once.
- The sequences of plays change once when this lands (FR-005); statistical tests assert NFL bands
  and keep passing.
- The Central's instant simulation of scheduled games (`simulateGameQuick`, seeded by the clock)
  stays as it is for games nobody opened; making it seeded and unifying it with the live path is
  outside this issue.
- The client keeps its 15-second timeout and "Try again"; with FR-004 the retry is safe.
- How the week's other games are decided and stored (all at the player's kickoff, or each on first
  need) is the plan's choice, guided by FR-014's measurement.
