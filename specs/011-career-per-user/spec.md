# Feature Specification: One Career per Player

**Linear**: RED-11 (https://linear.app/redzonegame/issue/RED-11/uma-carreira-por-usuario)

**Feature Branch**: `lpansarini/red-11-uma-carreira-por-usuario`

**Created**: 2026-10-21

**Status**: Draft

**Input**: User description: "Linear RED-11, Uma carreira por usuário. Started on 2026-10-21, after
RED-84, ahead of RED-85: the owner asked to start RED-85 or RED-11, whichever comes first; RED-11
comes first because RED-85's deadlock between players comes from the shared season, and the
per-snap work RED-85 measures changes shape once the data belongs to a career."

## Original Issue

**RED-11: Uma carreira por usuário**

Team RedzoneGame · project Modo Carreira · milestone Fase 2 · Temporada e carreira · label
Feature · no priority · created 2026-10-06 · blocks RED-83, RED-20, RED-19, RED-14 · related
RED-7, RED-85, RED-32, RED-35.

> ## Contexto
>
> Temporadas, jogos, estatísticas e elencos não têm dono no banco: todos os usuários dividem a
> mesma temporada. No navegador, com mais de uma conta, cada uma precisa do seu próprio mundo.
> Depende do Postgres (RED-5) e de a API saber quem está chamando (RED-7).
>
> ## Escopo
>
> - Tabela de carreiras: usuário, time, temporada atual e fase.
> - Temporada, jogos, estatísticas de time e de jogador e elencos (time de cada jogador,
>   contratos) ficam ligados à carreira.
> - Uma carreira nova recebe uma cópia do elenco base da liga.
> - RLS ligado em todas as tabelas: só o servidor do jogo escreve, e cada carreira só aparece para
>   o seu dono.
> - O time escolhido na seleção de franquia passa a pertencer à carreira, não ao usuário.
>
> ## Pronto quando
>
> - Duas contas jogam carreiras independentes no mesmo banco, e uma não vê nem altera os dados da
>   outra.
> - Os testes cobrem o isolamento entre duas carreiras.

**Comment** (Luiz Pansarini, 2026-10-16, changed the scope):

> A RED-18 trocou o plano do backend em 16/10/2026: no lugar do NestJS, o servidor do jogo vai
> para dentro do app Next na Vercel, como Server Components e Server Actions
> (`specs/018-backend-in-production`). Esta issue agora vem depois da RED-82, que faz essa troca
> com o jogador vindo da sessão. A RED-82 faz o papel que a descrição dá à RED-7, que foi
> cancelada.
>
> Um ponto a decidir aqui, do research D11 da spec 018: cada carreira tem uma temporada de 272
> jogos com uns 150 lances cada, e o plano grátis da Supabase tem 500 MB. A spec desta issue
> precisa decidir o que guardar dos lances dos outros jogos, por exemplo só o resumo deles depois
> que a semana termina.
>
> Depois desta vem a entrega do convite e do PostHog no `/play` (RED-83), que libera o beta.

## Clarifications

### Session 2026-10-21

- Q: What does a career keep of the week's games the player did not play, once the week advances?
  → A: Only the summary, as long as every standings screen keeps working: "O Play By Play não faz
  muito sentido aparecer depois, pq não temos um review. Eu quero só o que fique salvo para
  standings, e deve salvar corretamente." (FR-011, FR-015)
- Q: When a player leaves their team the career ends; what happens to its data? → A: It is kept,
  archived. (FR-002, FR-010)
- Q: The `users` table lets anyone read every account (email, phone, date of birth) through the
  public data interface; close it here? → A: Yes, in this issue: each account reads only its own
  row. (FR-014)
- Q (found while building, 2026-10-21): teams level on record and point differential have no
  tiebreak in Rankings, so their order can change between two reads; fix it here? → A: "Pode
  corrigir já ai". (FR-016)

## How it works today (mapped 2026-10-21, at 562404a2)

- The player's team is `users.favorite_team_id`, set by choosing a franchise and cleared by
  leaving the team. Nothing else in the game data has an owner.
- "The current season" is the shared `game_settings` row's season, or else the season with the
  highest year; a season's year is unique in the whole database. The 2026 season (256
  regular-season games, the real schedule) and the real rosters come from migrations.
- Every screen (Central, schedule, standings, stats, roster, team and game pages) and every change
  (live game kickoff, snap and Sim to End, simulating a game, advancing the week, the development
  season tools) reads and writes that one shared season. Simulating a game does not even check
  that the game is the player's.
- A live kickoff plays the week's other games (about 15) and stores their plays to be revealed
  snap by snap; this is why two players' live games of the same week write the same rows and end
  in `deadlock detected` (RED-85).
- Players are only ever changed by a roster status change; playing games and advancing weeks
  write stats only. Nothing ends a season or starts the next one.
- Every game table has row-level security on with no policies, and the browser reads no game
  table; the game's server connects as the database owner. The `users` table, however, has a
  policy that lets anyone read every row.
- Measured on the local database: a game's saved plays take about 58 KB, and the stored plays of
  a decided game waiting to be revealed about 175 KB. A whole season with every play kept is
  about 60 MB per career, so the free plan's 500 MB would hold fewer than ten careers.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Each player plays their own season (Priority: P1)

A signed-in player picks a franchise and gets their own career: their own 2026 season, schedule,
results, standings, stats and roster. Another player, on another account, picks a team (the same
one or another) and plays a season of their own. Nothing one of them does (a live game, a
simulated game, a roster change, advancing the week) shows up or changes anything in the other's
career.

**Why this priority**: the game cannot open to more than one person while everybody shares one
season: one player's week advance moves everyone's week, and two live games at once deadlock.
This is the whole issue's "done when".

**Independent Test**: two test accounts each start a career; one plays a live game to the end,
simulates the rest of the week and advances; the other still sees week 1 untouched, with every
game scheduled, empty stats and standings at 0-0, and can play its own week-1 game.

**Acceptance Scenarios**:

1. **Given** a signed-in player without a career, **When** they choose a franchise, **Then** a
   career starts with that team at week 1 of the 2026 season, with the league's full schedule, the
   league's base rosters, and no results.
2. **Given** two players with careers, **When** the first plays, simulates or advances anything,
   **Then** the second's Central, schedule, standings, stats, roster, team and game pages are
   exactly as they were.
3. **Given** two players who chose the same franchise, **When** each plays, **Then** each has their
   own results and stats for that team.
4. **Given** a player, **When** they ask for a game, a play, a team's stats or a player's stats that
   belong to another player's career (for example by typing its address), **Then** they get
   nothing from that career: the page answers "not found" and no change is made.
5. **Given** four players, each in their own career, **When** they play their live games of the
   same week at the same time, **Then** every snap of every game answers, with no deadlock.

---

### User Story 2 - The career stays with the player (Priority: P2)

A player who leaves and comes back, from any device, finds their career where they left it: same
team, same week, same results. The franchise they chose belongs to the career, not to their
account profile.

**Why this priority**: a career that resets or wanders is no career; but the isolation of
User Story 1 is what unblocks the beta.

**Independent Test**: a player plays to week 3, signs out, signs in again elsewhere, and lands on
the Central of their team at week 3 with their results.

**Acceptance Scenarios**:

1. **Given** a player with a career, **When** they sign in again, **Then** they land on their
   career's Central with its team, week and results.
2. **Given** a player with a career, **When** they leave their team, **Then** their career ends
   as decided in FR-010, and choosing a franchise again starts a new career at week 1.
3. **Given** a player without a career, **When** they open any career screen, **Then** they are
   sent to the franchise screen, as today's player without a team is.

---

### User Story 3 - The database holds many careers (Priority: P3)

The owner can let a beta group in without the free plan running out of space after a few
careers: what a career keeps of games it did not play is bounded.

**Why this priority**: it decides how many people the beta can hold, but only matters once
careers exist.

**Independent Test**: play a whole regular season in one career and measure the database space
that career takes; check it against SC-004.

**Acceptance Scenarios**:

1. **Given** a career that advanced past a week, **When** the week's other games are looked at,
   **Then** they keep only what the standings screens need (FR-011) and their play-by-play is
   gone.
2. **Given** a career whose week's play-by-play was just removed, **When** the player opens the
   standings, rankings, team comparison, team stats and leaders, **Then** every number is the
   same as before the removal.
3. **Given** a career's own team's games, **When** any of them is opened later, **Then** its
   whole play-by-play is still there.

### Edge Cases

- A player opens the game in two tabs and advances the week in one: the other tab's next change
  is refused or reloads, as a stale live game is today; it never writes to the other week.
- A player without a career calls a change directly (no page): it is refused, nothing is written.
- Two careers with the same team play the same week at the same time: no shared row is written,
  so neither waits for the other.
- The development season tools (create season, reset season, generate playoffs) act only on the
  caller's career; a reset never touches another career.
- A player who had chosen a team before careers existed: see Assumptions.
- A career's own season end (after the playoffs) is out of scope here, as it is today: nothing
  starts a next season.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The game MUST keep a career per player: its player, its team, its current season
  and the phase of that season (regular season, playoffs, finished).
- **FR-002**: A player MUST have at most one active career at a time; careers they ended stay
  stored, archived, and are never shown or changed by the game in this issue.
- **FR-003**: Choosing a franchise MUST start a career for a player without one, at week 1 of the
  league's 2026 season (the real schedule the database already holds), with the league's base
  rosters as the career's own copy and no results, stats or plays.
- **FR-004**: A career's seasons, games, plays, live game state, the week's decided games, team
  and player stats, standings and roster (which team each player is on, their status and contract)
  MUST belong to that career. Teams, stadiums, league rules, the league's identity and the base
  rosters stay shared and are never changed by playing.
- **FR-005**: Every game screen MUST show only the signed-in player's career; nothing from another
  career is ever read into a page.
- **FR-006**: Every change (live kickoff, snap, Sim to End, simulating a game, advancing the week,
  a roster status change, the development season tools) MUST act only on the caller's career, and
  MUST refuse, without writing, a game, player or season that is not in it.
- **FR-007**: Two careers' changes MUST never write the same rows, so players never wait on or
  deadlock with each other.
- **FR-008**: The team a player chose MUST be the career's team; the account profile no longer
  decides the player's team.
- **FR-009**: Row-level security MUST stay on in every game table, with no access through the
  public data interface: only the game's server reads and writes game data, careers included.
- **FR-010**: Leaving the team MUST end the player's career and archive it with all its data;
  choosing a franchise afterwards starts a new career (FR-003). Choosing another franchise on the
  change-franchise screen does both at once; choosing the career's own team again keeps it (found by
  the review on 2026-10-21: the profile's "Change franchise" link chooses without leaving first).
- **FR-011**: Once a career's week advances, the week's games the player's team did not play MUST
  keep only what the standings screens need (standings with their tiebreakers, rankings, team
  comparison, team stats and the stats leaders): the result, the team box score and the player
  stats. Their play-by-play and their decided plays MUST be deleted then. The player's own games
  keep every play.
- **FR-012**: The isolation between two careers MUST be covered by tests that play, simulate and
  advance in one career and check, on every screen's data and every change, that the other is
  untouched (the issue's "done when").
- **FR-013**: The four-simultaneous-live-games run that deadlocked in RED-84's validation MUST be
  repeated with four careers through the transaction pooler and finish without errors.
- **FR-014**: Through the public data interface, an account MUST read only its own row of the
  `users` table; nobody can list other accounts' email, phone or date of birth. A test proves an
  account cannot read another's row.
- **FR-015**: Everything the standings screens show MUST be saved when each game ends, so deleting
  the play-by-play changes none of it; tests check every standings screen's numbers before and
  after the removal, over a whole simulated week.

- **FR-016**: Rankings MUST order teams level on win percentage and point differential the same
  way every time: by points scored, then by team. A team's roster and the stats leaders level on a stat MUST also come in
  the same order every time, by name (found in the running game on 2026-10-21: both reordered after
  another career played).

### Key Entities

- **Career**: one player's game world. Belongs to one player; has a team, a current season and its
  phase, and is either active or ended (archived); owns everything that playing changes.
- **Season (of a career)**: the 2026 season as that career plays it: weeks, current week,
  status, its games and standings.
- **Career roster**: the career's copy of where each league player plays, with status and
  contract; starts as the league's base rosters.
- **Base league data**: teams, stadiums, league rules, the league's identity, the base rosters and
  the 2026 schedule; shared by every career, changed only by migrations.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Two accounts play independent careers in the same database; after one plays a whole
  week (live game, the rest simulated, week advanced), every screen of the other shows the same
  data as before, checked by tests and once in the running game.
- **SC-002**: Four careers playing their live games of the same week at the same time through the
  transaction pooler finish every snap, with zero deadlocks and zero failed requests.
- **SC-003**: Starting a career (choosing a franchise until the Central shows) takes under 3
  seconds on the local stack.
- **SC-004**: A career that played a whole regular season takes under 10 MB of database space, so
  the free plan holds at least 40 such careers next to the base data, archived careers included.
- **SC-005**: No request for another career's game, player or stats returns any of its data or
  changes it, for every page and change of the game.

## Assumptions

- The game opens to the beta from a clean start (the owner's call on 2026-10-15: no backfills
  for data written before a change): today's shared season and its results are not moved into anybody's career,
  and a player who had chosen a team before this change chooses a franchise again, which starts
  their career. The real project holds only the owner's test data.
- A career's season is the 2026 season; the next season, the offseason, player development,
  aging, injuries and contracts changing are not built yet, and stay out of scope (career mode
  issues after this one). The career's roster keeps contracts as they are today.
- The browser keeps reading no game table; isolation is enforced by the game's server, which
  takes the career from the session (RED-82), and by tests. Row-level security keeps the public
  data interface out.
- The Express backend is no longer used by the game (RED-82); it is changed only as far as the
  shared packages it imports need, and it leaves in RED-32.
- One career per player covers the beta; several careers per player and leagues with friends
  (RED-20) come later and can grow from the career entity.
- Performance of the per-snap work, the load test and caching stay in RED-85, which is measured on
  careers after this issue; this issue only has to remove the cross-player deadlock.
