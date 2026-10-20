# Feature Specification: The Game's Server in the Site, the Player from the Session

**Linear**: RED-82 (https://linear.app/redzonegame/issue/RED-82/servidor-do-jogo-no-next-com-server-components-e-server-actions)

**Feature Branch**: `lpansarini/red-82-servidor-do-jogo-no-next-com-server-components-e-server`

**Created**: 2026-10-17

**Status**: Draft

**Input**: User description: "Linear RED-82, started on 2026-10-17 right after RED-81 merged (PR #41,
d5cd7220). The second delivery on the road to the closed beta that RED-18 laid out
(`specs/018-backend-in-production`, research D2, D4, D7, D8, D9, D13, `contracts/functionMap.md`)."

## Original Issue

**RED-82: Servidor do jogo no Next com Server Components e Server Actions, usuário vindo da sessão**

Team RedzoneGame · project Modo Carreira · no milestone · no labels · no priority · created
2026-10-16 · no comments · blocked by RED-81 · blocks RED-11, RED-32 · related to RED-53 (and
RED-7, RED-27 to RED-31, canceled).

> ## Contexto
>
> Decisão da RED-18 (`specs/018-backend-in-production`): o servidor do jogo roda dentro do app Next
> (`packages/website`) na Vercel, sem API pública. As páginas leem os dados em Server Components, e
> toda mudança, inclusive o snap do jogo ao vivo, é uma Server Action que a tela chama como função
> (research D2). Foi a escolha do dono: "da mais autonomia pra criar funções específicas, ou
> organização melhor".
>
> Depois da RED-81, nenhum jogo mora na memória do servidor, então essas funções rodam como funções
> da Vercel. Esta entrega troca as chamadas das telas ao Express por essas funções.
>
> ## Escopo
>
> - **O motor vira pacote próprio** (research D7). `packages/backend/src/simulation` vai para
>   `packages/engine`, importado pelo Express (até ele sair) e pelo Next. O acesso ao banco sai do
>   motor (`@/db/connection`), e os helpers puros vão junto com ele (`ovrModifiers`,
>   `playerStatsTracker`, `defensiveStatsFromPlay` e as partes puras de `recordGameResult`).
> - **Camada de dados** em `game/server/data/<domínio>/<consulta>.ts`, com `import 'server-only'` e
>   uma consulta por arquivo. Cada página (`app/play/**/page.tsx`) lê o que a tela precisa e entrega
>   como props. Filtros vêm de `searchParams` (por exemplo `/play/standings?team=GB`).
> - **Server Actions** em `game/server/actions/<domínio>/<ação>.ts`, com `'use server'` e uma ação
>   por arquivo. Cada uma valida a entrada com os schemas Zod do shared, age só pelo jogador
>   verificado e revalida as páginas cujos dados mudou. O `games/playSnap` recebe o número do lance
>   que espera fazer (D4).
> - O mapa de cada rota de hoje para a consulta ou ação que a substitui está em
>   `contracts/functionMap.md` da spec 018: umas 45 das cerca de 100 rotas do Express. As rotas que
>   nenhuma tela chama ficam para trás e saem com o Express (RED-32).
> - **O jogador vem da sessão** (D9). Uma função `verifyPlayer` lê a sessão uma vez por requisição
>   (`cache` do React), e toda consulta e ação começa dela; nenhuma função recebe id de usuário da
>   tela. Sem sessão, a página manda para `/play/login` e a ação falha com "não autenticado". O
>   `POST /users/sync` sai, porque o trigger `handle_new_user` já cria a linha do usuário. O bypass
>   dos testes ponta a ponta (`NEXT_PUBLIC_E2E_AUTH`) continua funcionando, e só em
>   desenvolvimento. Isso cobre a RED-53.
> - **Deploy com o jogo aberto** (D13). Depois de um deploy, uma aba antiga que chama uma Server
>   Action recebe "Failed to find Server Action". O jogo trata essa resposta recarregando a página
>   uma vez, e como o estado está no banco, a partida continua no mesmo snap.
> - **Banco** (D8). Drizzle e postgres-js pelo pooler de transação da Supabase (porta 6543), com
>   prepared statements desligados, pool pequeno e `attachDatabasePool` de `@vercel/functions`. O
>   schema e os repositórios mudam de lugar junto com as consultas, e as migrations continuam em
>   `supabase/migrations`.
> - **Cache.** O site roda com `cacheComponents`. As páginas do jogo leem o cookie da sessão, então
>   são renderizadas a cada requisição, dentro do `Suspense` do layout do `/play`, e nada que é de
>   um jogador vai para um cache compartilhado.
> - **A flag cobre tudo.** As Server Actions são POST para o endereço da própria página, então o
>   `proxy.ts`, que já casa `/play/:path*`, fecha as ações junto com as telas quando a flag `game`
>   está desligada.
>
> ## Passos do dono (antes da primeira página com banco em produção)
>
> - Nas variáveis de Production do projeto `website` na Vercel: `DATABASE_URL` apontando para o
>   pooler de transação do projeto Supabase real.
> - A região das funções do projeto igual à região do projeto Supabase, porque cada snap faz várias
>   consultas.
>
> ## Pronto quando
>
> - O jogo inteiro roda localmente só com o Next, com o Express parado: nenhuma tela chama mais
>   `NEXT_PUBLIC_API_URL`.
> - Duas cópias do servidor respondem, alternando, os snaps de um mesmo jogo sem erro (SC-006 da
>   spec 018).
> - Uma ação chamada com o id de outro jogador não muda nada desse jogador (teste; SC-008).
> - Uma ação sem sessão falha, e uma página sem sessão manda para o login (teste).
> - Publicar uma versão nova no meio de uma partida: o snap seguinte recarrega a página e o jogo
>   continua sem lance perdido nem repetido (SC-005 com D13).
> - Cada parte nova tem teste que falha sem ela, e o `yarn test` está verde.
>
> ## Relações
>
> Depende da RED-81. Cobre a RED-53. A RED-11 (uma carreira por usuário) e a RED-32 (tirar o
> Express) dependem desta.

## Clarifications

### Session 2026-10-17 (owner)

- Q: Who may run the Central's development tools (generate the schedule, reset the season, create a
  season, generate the playoffs) once the game is on the site? → A: Only in development; in
  production they are hidden and refused, so no beta player can reset the league everyone shares
  (FR-018).
- Q: One pull request at the end, several issues, or the same issue in parts? → A: The same issue
  and spec, three pull requests merged in order, each leaving the game playable (FR-017).

### Session 2026-10-20 (owner, on pull request 3)

- Q: The live game's actions take any game of the player's team, from any week, as the Express did
  (the first measurement played week 8 while the season was at week 3). Refuse a change outside the
  current week? → A: Yes, as recommended (FR-019).
- Q: The standings' team page lists the unplayed games as `0-0 T` (carried over from the Express's
  route in pull request 2). Change it? → A: Yes, as recommended: an unplayed game shows no score and
  no result (FR-020).

### Session 2026-10-17 (facts read at main d5cd7220)

- **What the screens call today**: 26 files of the game, the site's `lib` and `components` still
  call the Express through `NEXT_PUBLIC_API_URL` (`env.apiUrl`). RED-81 changed the live game's
  part of RED-18's function map: the week's timer routes and the game reset are gone, and the live
  game now calls `kickoff`, `play` and `finish` with a snap number and reads
  `GET /simulation/game/:gameId/state` to reopen a game. The shell still calls `POST /users/sync`
  and `/users/:userId/team` (choose, read, leave) and `/users/:userId/onboarding`.
- **Who the caller is today**: nobody checks. Every user route takes the user id from the address,
  the hub and roster routes take a team id, and the Express trusts both (RED-53).
- **The session** already lives in cookies (`@supabase/ssr`): `lib/supabase/server.ts` builds the
  server client, and `proxy.ts` gates `/play` and `/play/:path*` with the `game` release flag. The
  E2E bypass (`NEXT_PUBLIC_E2E_AUTH=1`) replaces the identity in the client's `AuthProvider` only.
- **Rendering**: the site runs with `cacheComponents`; `app/play/layout.tsx` wraps the game's shell
  in one `Suspense`.
- **The engine** (`packages/backend/src/simulation`) is about 9,200 lines without tests; the live
  game's pipeline RED-81 built (`runLiveChange`, `decideWeekGames`, `revealWeekGames`, the saved
  situation, the write sink) lives next to it in `services/backgroundGameSimulation`, and both read
  the database through `getDatabase()`.
- **The database connection** is `postgres(url, { max: 10 })` with prepared statements on, which
  Supabase's transaction pooler does not accept.
- **Cost known so far** (RED-81, local stack): a snap makes about 40 statements, 21 ms median and
  27 ms 95th percentile; the kickoff that decides the week's other games takes 489 ms.
- **Measured on the site's server** (2026-10-20, `measure:live-game` against `next dev` on the local
  stack, research D13): a whole game of 165 snaps through the `playSnap` action, median 44 ms, 95th
  percentile 94 ms, max 262 ms, 165 of 165 under 1 second (SC-006). The kickoff, which decides the
  week's other games and was the first action the dev server ran, took 1,405 ms; the finish 33 ms.
  The snap costs about twice RED-81's through the Express; the difference was not broken down (the
  action also checks the session, the release flag and the team, and `next dev` is not a build).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game plays with the site alone (Priority: P1)

A player opens redzoneboss.com/play and uses every screen of the game (choose a franchise, the
Central, roster, schedule, standings, profile, a live game from kickoff to final, advancing the
week) without any separate server running. Everything the screens show comes from the site, and
every change the player makes goes through the site.

**Why this priority**: it is the condition for the closed beta (RED-18): the separate server never
runs in production, so until the screens stop calling it the game cannot be published.

**Independent Test**: stop the separate server, play the quickstart's whole path (franchise,
Central, a live game to final, advance the week, standings), and check that no screen tried to
reach it.

**Acceptance Scenarios**:

1. **Given** the separate server is stopped, **When** the player goes through every game screen,
   **Then** each one shows its data and no request goes to the separate server.
2. **Given** a screen that filters (standings by team, the schedule by week), **When** the player
   changes the filter, **Then** the address carries the filter and the page shows the filtered
   data, the same after a reload or from a shared link.
3. **Given** the player changes something (roster status, profile, choosing a franchise, advancing
   the week), **When** the change is saved, **Then** every screen that shows that data shows it
   updated, without a manual reload.

---

### User Story 2 - A player only ever acts as themselves (Priority: P1)

Every read and every change of the game is done for the signed-in player, identified by the site
from their session. A player cannot read or change another player's profile, settings, onboarding,
franchise choice or roster by changing an address or a request.

**Why this priority**: today the separate server trusts whatever user id the screen sends (RED-53);
with outside players in the beta that is a direct way to change someone else's data.

**Independent Test**: as player A, call each change with player B's ids and check that nothing of
B's changed; call each change and open each page without a session.

**Acceptance Scenarios**:

1. **Given** player A is signed in, **When** A sends a change naming player B's id or team,
   **Then** nothing of B's changes and the change acts on A or fails.
2. **Given** no session, **When** a game page is opened, **Then** the player is sent to the sign-in
   page.
3. **Given** no session, **When** a change is sent, **Then** it fails as "not signed in" and
   nothing changes.
4. **Given** a new account signs up, **When** it first opens the game, **Then** its player record
   already exists, with no extra call from the screen.

---

### User Story 3 - The live game runs on the site, through deploys (Priority: P1)

The player plays a live game (coin toss, kickoff, every snap, Sim to End) with the site's server.
Several copies of that server may answer the same game, and a new version may be published while
the game is open; the game continues without a play lost or repeated.

**Why this priority**: the live game is the heart of the game and the part most sensitive to how
the server runs; RED-81 made it stateless so it can run here.

**Independent Test**: play a game with two copies of the server answering alternate snaps, and
publish a new version mid-game.

**Acceptance Scenarios**:

1. **Given** two copies of the site's server, **When** they answer alternate snaps of one game,
   **Then** the play-by-play reads as one server's.
2. **Given** a game open in a page loaded before a new version was published, **When** the player
   snaps, **Then** the page reloads once, opens the game where it stood, and the next snap
   continues it, with no play lost or repeated.
3. **Given** a snap retried or doubled (a slow answer, two taps, two tabs), **When** both arrive,
   **Then** one play is made, as in RED-81.

---

### User Story 4 - The release flag closes everything (Priority: P2)

With the `game` flag off, nothing of the game answers: its pages and its changes alike.

**Why this priority**: the game's changes now live at the pages' own addresses; the flag must keep
covering them so the owner can open the game only when ready (RED-83).

**Independent Test**: turn the flag off and send a page request and a change to the game.

**Acceptance Scenarios**:

1. **Given** the flag is off, **When** a game page or a game change is requested, **Then** the
   answer is "not found" and nothing changes.

---

### User Story 5 - Ready for production (Priority: P2)

The owner can publish the site with the game's server inside and knows what to set once: the
production database connection and the functions' region. A snap on the site's server costs about
what it cost on the separate one.

**Why this priority**: it is what RED-83 (the beta) waits for; the numbers decide whether the
region and the pooler settings are enough.

**Independent Test**: the owner's steps written in the quickstart; a whole local game timed on the
site's server.

**Acceptance Scenarios**:

1. **Given** a whole local game played on the site's server, **When** it ends, **Then** the median
   and 95th percentile of the snap time are recorded here, next to RED-81's.
2. **Given** the owner's steps, **When** they are followed, **Then** the production site reaches
   the real database through its shared connection pool.

### Edge Cases

- A page loaded before a deploy calls a change the new version renamed or removed: the page
  reloads once and does not loop if the reload also fails.
- A session that expires mid-game: the next snap fails as "not signed in" and sends the player to
  sign in; the game continues at the same snap after signing in.
- A player with no franchise opens a page that needs one: sent to choose a franchise, as today.
- A filter value that does not exist (an unknown team, a week past the season): the page shows the
  unfiltered or empty view, never an error page.
- Many instances of the server opening database connections at once: they share the pooled
  connections and none fails for lack of one under the beta's load.
- The E2E test identity must never work outside development.
- The separate server keeps running on the developer's machine for the routes no screen calls; it
  must keep its own tests green until RED-32 removes it.
- The development tools on the Central (generate the schedule, reset the season, create a season,
  generate the playoffs) change the league every player shares until RED-11: they work only in
  development (FR-018).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every game screen MUST get its data from the site and send its changes to the site;
  no screen may call the separate server (`NEXT_PUBLIC_API_URL`).
- **FR-002**: Pages MUST read what their screen needs on the server and hand it to the screen;
  filters MUST be part of the page's address.
- **FR-003**: Every change MUST validate its input with the shared schemas, act only for the
  signed-in player, and refresh the pages whose data it changed.
- **FR-004**: The signed-in player MUST be identified from the session, once per request; no read
  or change may take a user id from the screen.
- **FR-005**: Without a session, a game page MUST send the visitor to sign in and a change MUST
  fail as "not signed in" with nothing changed.
- **FR-006**: A new account's player record MUST exist without a call from the screen (the sign-up
  trigger), and the screen's sync call MUST be removed.
- **FR-007**: The E2E test identity MUST work only in development.
- **FR-008**: The live game's kickoff, snaps, Sim to End and reopening MUST run on the site's
  server with RED-81's rules: one change per snap number, the saved situation, the week's games
  revealed with the live clock.
- **FR-009**: When a change fails because the page was loaded before a new version, the game MUST
  reload the page once and continue from the saved state.
- **FR-010**: With the `game` flag off, the game's pages and changes MUST answer "not found".
- **FR-011**: Data belonging to a player MUST never be served from a cache shared between players.
- **FR-012**: The engine MUST be usable by both the site and the separate server, with no database
  access of its own.
- **FR-013**: The site's database connection MUST work through Supabase's transaction pooler from
  many short-lived instances (prepared statements off, a small pool released before an instance
  suspends).
- **FR-014**: The separate server's routes that no screen calls MUST keep working on the
  developer's machine until RED-32, with their tests green.
- **FR-015**: Each new piece MUST have a test that fails without it.
- **FR-016**: The median and 95th-percentile snap time over a whole local game on the site's
  server MUST be recorded in this spec.
- **FR-017**: The move MUST leave the game playable at every step, screens moving domain by domain
  while the separate server answers the rest. It is delivered under this issue and this spec as
  three pull requests merged in order: (1) the engine as its own package, the database connection
  for the pooler, the verified player from the session and the first screens; (2) the other
  screens, domain by domain; (3) the live game and the reload after a deploy. `/finish-issue` runs
  after the third.
- **FR-018**: The Central's development tools (generate the schedule, reset the season, create a
  season, generate the playoffs) MUST work only in development: in production they are not shown
  and their changes are refused.
- **FR-019**: The live game's changes (the kickoff, a snap, the finish) MUST act only on a game of
  the season's current week, the earliest week with an unfinished game, as the Central offers it. A
  finished game is still answered as over.
- **FR-020**: A team's game history MUST show a game not played yet as scheduled (or postponed),
  with no score and no result, and a game being played with its score so far.

### Key Entities

- **Verified player**: the signed-in user as the session names them, the starting point of every
  read and change; their franchise (team) comes from their record, never from the screen.
- **Page data**: what a game page reads for its screen, by player and by the filters in its
  address.
- **Change**: something the player does (choose a franchise, set a player's status, snap, advance
  the week), validated and done for the verified player, refreshing the pages it affects.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: With the separate server stopped, a player completes the whole quickstart path
  (franchise to the next week's Central) with 0 requests to it.
- **SC-002**: 100% of the game's changes refuse a request without a session, and 0 changes alter
  another player's data when called with that player's ids.
- **SC-003**: Two copies of the server answering alternate snaps of a whole game produce the same
  play-by-play as one.
- **SC-004**: A version published mid-game: the next snap reloads once and the game ends with no
  play lost or repeated.
- **SC-005**: With the flag off, 100% of game pages and changes answer "not found".
- **SC-006**: In a whole local game on the site's server, 95% of snaps answer in under 1 second,
  and the numbers are recorded next to RED-81's.

## Assumptions

- Until RED-11, every player shares one league and one current week, as today; advancing the week
  and simulating a game stay open to any signed-in player.
- The separate server stays on the developer's machine for the routes no screen calls and leaves
  with RED-32; its tests keep running until then.
- Server Actions run one at a time per page, which suits the live game; screens that need fresh data
  after a change get it from the change's refresh.
- Vercel's Skew Protection is a paid feature; the reload on a stale page (FR-009) covers deploys
  until the site moves to a paid plan.
- The owner sets the production database connection and the functions' region before the first
  production page reads the database; until then the game stays behind its flag.
- The local database starts clean for the launch (owner, 2026-10-15); no data migration is needed
  for the move.
- The routes and screens that RED-17 (market) will build are out of scope.
