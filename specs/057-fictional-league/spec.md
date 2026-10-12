# Feature Specification: A Fictional Demo League for Marketing Screenshots

**Linear**: RED-57 (https://linear.app/redzonegame/issue/RED-57/liga-ficticia-times-cidades-e-cores-proprios-sem-nomes-de-jogadores)

**Feature Branch**: `lpansarini/red-57-liga-ficticia-times-cidades-e-cores-proprios-sem-nomes-de`

**Created**: 2026-10-11

**Status**: Draft

**Input**: User description: "Linear RED-57, started with /start-issue on 2026-10-11, next after
RED-58. First the user chose the city-only model ('acho que pode ser a terceira linha') and
confirmed the blurred site preview is part of it ('acho que é pra tirar o blur tb né?'). Then they
narrowed the issue: 'acho que seria legal talvez faz só os prints do site ser com isso, o jogo em
si pode ser o real, até os logos'."

## Original Issue

**RED-57: Liga fictícia: times, cidades e cores próprios, sem nomes de jogadores reais**

Team RedzoneGame · no project · no milestone · label Feature · priority Medium · blocks RED-56 ·
related to RED-55 · no comments

> ## Contexto
>
> O research da RED-56 (2026-10-10) mostrou que o jogo usa marcas da NFL:
>
> - os 32 times reais, com AFC/NFC, divisões, estádios (Lambeau Field, Arrowhead) e as cores
>   oficiais, todos em `supabase/migrations/20261007122718_reference_data.sql`;
> - o gerador de jogadores junta nomes e sobrenomes de atletas conhecidos e às vezes forma um nome
>   real inteiro ("Patrick Mahomes" como LG dos Giants, "Vita Vea" como RB de Washington).
>
> Nomes, apelidos, logos e cores dos times são marcas registradas, e nome de atleta em uso
> comercial pede licença (NFLPA nos EUA; art. 18 do Código Civil no Brasil). O Football Manager
> deixou de ser vendido oficialmente no Brasil em 2017 por causa de direito de imagem. Jogos sem
> licença, como Retro Bowl e Draft Day Sports, usam ligas fictícias ou só cidades.
>
> Enquanto isso não muda, nenhum print ou clipe do jogo pode ir para o marketing, o que trava a
> RED-56.
>
> ## Escopo
>
> - Uma liga com 32 franquias fictícias (cidade, apelido, sigla e cores próprios, sem imitar
>   uniformes reais), conferências e divisões com nomes próprios e estádios fictícios.
> - Nenhum nome de jogador igual ao de um atleta real conhecido: bloquear as combinações no gerador
>   ou trocar a base de nomes.
> - Decidir como fica a liga real: some, ou continua como opção editável pelo jogador ("pacote da
>   comunidade").
> - Uma migration nova com a liga, sem editar as já aplicadas.
>
> ## Perguntas em aberto
>
> 1. Liga fictícia completa, ou só cidades (modelo Retro Bowl)?
> 2. A liga real continua editável pelo jogador ou sai de vez?
> 3. Dá para fazer só uma liga de demonstração para o marketing antes da troca completa?
>
> ## Pronto quando
>
> - Nenhuma tela do jogo mostra nome, sigla, cor ou estádio de time real, nem nome de atleta real.
> - A imagem de prévia do site pode ser trocada por um print limpo.

## Clarifications

### Session 2026-10-11

- Q: Fictional league or only cities (issue question 1)? → A: Only cities, the Retro Bowl model.
  The three options were weighed:
  - phonetic or spelling copies such as "Kansas City Chefs": high risk;
  - the real city plus a new nickname: low risk;
  - the city alone: minimal risk.

  The user chose the city alone.

- Q: Under the city-only model, New York and Los Angeles each have two teams. How is the second
  one named? → A: After a neighboring city: New York and New Jersey, Los Angeles and Orange County.
- Q: Players' colleges are real universities. Do they stay? → A: Yes. They are biographical
  background, not team marks; unlicensed games such as Draft Day Sports use real colleges.
- Q: How does the league look inside the game (issue questions 2 and 3)? → A: **The game keeps
  the real league**, and the fictional league is only a demo for marketing screenshots. Before
  choosing, the user was told:
  - clean screenshots cover the ad (art. 18 of the Civil Code is about commercial advertising);
  - they do not cover selling a game that uses the marks, or athletes' rights inside a game;
  - logos add copyright to trademark and are the usual target of takedown notices;
  - players' own screenshots will show the real league;
  - the site would show a league the player does not find in the game.

  The user still chose this option over "fictional league plus a community pack later" and "real
  until charging".

- Q: Do the real teams' logos come in this issue? → A: No. They are a separate issue, RED-59
  ("Logos dos times reais no jogo"), created on 2026-10-11.

### Session 2026-10-12

- Q: Do the demo teams get their own colors? → A: No. **The demo keeps each team's real
  colors**; only the names change (cities, abbreviations, stadiums, conferences, league, final and
  players). The user chose it after being told that a city with its official color pair (Kansas
  City in red and gold) still points to the real team on the print, and that the issue counts the
  official colors among the marks.

- Q: Which screens must show the demo? → A: **Only the Central, for the site's preview image.**
  At the mid-build checkpoint the user restated that the game's league is real and the fictional
  names exist only to take that print. The franchise choice, roster, standings, schedule and live
  game are not converted, and the default season name is not changed. User Story 1, FR-009 and
  SC-002 were narrowed to the Central; the clips and posts of RED-56 are not served by this issue.

- Q: The print shows the game header's old helmet logo. → A: The game header takes the site's
  "REDZONE BOSS" wordmark (in this issue), and the print's header strip is replaced with a fresh
  capture of it. The header holds no team data, so the rest of the capture stays as taken.
- Q: Real team logos, real 2026 rosters with their real names, and real OVR? → A: Separate
  issues after this one: RED-59 for the logos and a new issue for the rosters and OVR.

Issue questions 2 and 3 are answered by that choice. The real league stays in the game, and the
demo exists only for screenshots, so there is no full swap and no community pack.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A capture session shows only the fictional league (Priority: P1)

The maintainer wants a screenshot of the Central for the site. They switch their local game to
the demo league with one command and take the capture. Then they switch back to the real league
with one command.

While the demo is loaded, the Central (with the career bar above it) shows teams known only by
their city. Each team has its own abbreviation and stadium and keeps its real colors, and the
players have fictional names. The conferences carry the game's own names. Nothing on the Central
names the NFL, AFC, NFC, a real nickname, a real stadium or a real athlete.

**Why this priority**: it is the site preview the issue asks for. (Narrowed on 2026-10-12, see
Clarifications.)

**Independent Test**:

1. Switch a local database to the demo with the game flag on, and open the Central.
2. Count the real marks: zero.
3. Switch back and confirm the real league is exactly as before.

**Acceptance Scenarios**:

1. **Given** a local database with the real league, **When** the maintainer switches to the demo,
   **Then** every team on the Central shows its city, its abbreviation and its stadium, and no
   nickname or real stadium.
2. **Given** the demo is loaded, **When** the maintainer opens the Central with their franchise,
   **Then** their team shows the demo identity everywhere, including wherever the game kept its own
   copy of the team's details.
3. **Given** a capture session is over, **When** the maintainer switches back, **Then** the real
   league, its players and the season are restored as they were.

---

### User Story 2 - The site shows the game without blur (Priority: P1)

A visitor to redzoneboss.com sees a sharp screenshot of the game's Central where the blurred
preview is today. The screenshot was taken in a demo session.

**Why this priority**: it is the issue's own "done" line and the first visible use of the demo.

**Independent Test**: open the site's home page and check that the preview is sharp, shows the
demo league, and passes the same review as the Central.

**Acceptance Scenarios**:

1. **Given** the published site, **When** a visitor opens the home page, **Then** the preview shows
   the Central without blur and without any real mark.

---

### User Story 3 - The game itself stays real (Priority: P1)

Players of the game keep seeing the real league: the real teams with their nicknames and colors,
AFC and NFC, the Super Bowl, and the player names they have today. The demo changes nothing in
production, and nothing for a local database that never loads it.

**Why this priority**: it is the user's decision. Any change made so the demo can show its own
names must leave the real game looking as it does now.

**Independent Test**: with the real league loaded, compare the Central before and after this
change. Team names and conference labels are the same.

**Acceptance Scenarios**:

1. **Given** the real league, **When** a player opens any game screen after this change, **Then** it
   shows the same team, conference, season and final names as before.
2. **Given** this change is merged, **When** the real project receives `main`, **Then** its teams,
   stadiums, players and season are unchanged.

---

### Edge Cases

- **Two teams in one city**: the second team in New York is New Jersey, and in Los Angeles it is
  Orange County. Each keeps a distinct abbreviation.
- **Names fixed in the code**: on the Central, the conference labels come from the teams' codes.
  They must take their names from the loaded league, or the demo would leak "NFC". (The live
  commentary, the bracket's "Super Bowl" and the scoreboard's "NFL - Week" are outside the
  Central, so they are not changed.)
- **The game's copy of the chosen franchise**: the game keeps its own copy of the franchise's
  details. A demo session must not show the real team through that copy, and switching back must
  restore it.
- **Plays recorded before the switch** carry the real abbreviations and names in their text. The
  demo is loaded over the local season as it stands, so the Central keeps its results and
  standings. (Amended by the
  plan on 2026-10-12: the first draft started every session from a clean season, which would leave
  the Central at week 1 with no results.)
- **The shared local database**: the main checkout and the worktrees share one local database. A
  demo session changes it for every checkout until the switch back. The backend has to be restarted
  after each switch, as after `yarn db:reset`.
- **A coincidental match**: a common fictional name may match an obscure former athlete. The
  blocklist decides what counts. A name it does not list is acceptable, and the list is where to
  add one.
- **Logos**: the game has none today. When RED-59 adds the real ones, the demo must hide them;
  that issue owns this.
- **Screens other than the Central**: they keep their real names and copy, even with the demo
  loaded. They are not captured. A later capture of any of them would need it covered first.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The maintainer MUST be able to load the demo league into a local database with one
  command, and to restore the real league with one command (`yarn db:reset` counts).
- **FR-002**: The demo league's data MUST NOT reach the real project. It ships as no migration and
  changes no production data.
- **FR-003**: The demo MUST have 32 teams, each shown by its city or region alone. The second team
  in New York is New Jersey, and the second in Los Angeles is Orange County.
- **FR-004**: Each demo team MUST have:
  - a unique three-letter abbreviation derived from its city or region;
  - its real team's colors, unchanged (clarified 2026-10-12);
  - a stadium with a fictional name, where no real stadium or sponsor name may appear.
- **FR-005**: The demo MUST give the two conferences, the season and the final game the game's own
  names. Divisions keep their direction names. The names are proposed in the plan and confirmed by
  the user.
- **FR-006**: Every demo player MUST have a fictional name, under three rules:
  - no full name matches an athlete on the blocklist;
  - no full name is a close variation of one;
  - no first name or surname strongly tied to one famous athlete (Mahomes, Kelce, CeeDee) appears
    at all.

  Positions, attributes, teams and colleges stay as in the real league.

- **FR-007**: The athlete blocklist MUST cover current professional football players and
  well-known former ones. It MUST live in the repository, so names can be added later.
- **FR-008**: An automated check MUST fail when any demo team, stadium or player name matches the
  lists of real teams, real stadiums or blocked athletes.
- **FR-009**: With the demo loaded, the Central and the career bar above it MUST take every team,
  stadium, conference and player name from the loaded league, never from names fixed in the code.
  (Narrowed on 2026-10-12 from the franchise choice, roster, standings, schedule and live game.)
- **FR-010**: With the demo loaded, the game's own copy of the chosen franchise MUST show the demo
  identity. With the real league restored, it MUST show the real one again.
- **FR-011**: With the real league, every game screen MUST show the same names as before this
  change: the real teams, AFC, NFC, the Super Bowl and the current player names.
- **FR-012**: The site's preview image MUST be replaced by a sharp screenshot of the Central taken
  in a demo session, free of any real mark.
- **FR-013**: The repository MUST document a capture session: load the demo, restart the backend,
  capture, review the captures against the real-mark lists, and restore the real league.

### Key Entities

- **Demo league**: the fictional data loaded only on request. It has:
  - 32 teams by city, with abbreviations and stadiums, and the real teams' colors;
  - fictional names for the existing players;
  - names for the two conferences, the season and the final game.
- **Real league**: what the game ships and keeps. The demo is loaded over it and restored from it.
- **Real-mark lists**: the real teams (nicknames and abbreviations), the real
  stadiums and the blocked athletes. The automated check compares the demo against them.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Comparing the demo league with the real-mark lists finds 0 matches. The comparison
  covers 32 teams, 32 stadiums and 1,792 player names.
- **SC-002**: With the demo loaded, the Central shows 0 real nicknames, real abbreviations, real
  stadiums or real athletes, and 0 uses of "NFL", "AFC", "NFC" or "Super Bowl".
- **SC-003**: A capture session takes one command to start and one to end (`yarn db:reset`), plus
  restarting the backend after each. After it ends, the real league shows 0 differences from a
  fresh reset.
- **SC-004**: With the real league, the game's screens show the same names as before the change,
  so a reviewer finds 0 differences in team, conference, season or final names.
- **SC-005**: The site's home page shows the preview without blur, and the preview passes the
  SC-002 review.
- **SC-006**: Adding a real athlete's name to the demo data makes the automated check fail.

## Assumptions

- **Accepted risk.** The user decided on 2026-10-11 that the game keeps the real league and gets
  real logos (RED-59), after hearing the risks listed under Clarifications. This spec does not
  revisit that decision. Nothing here is legal advice. On 2026-10-12 the user also chose to keep
  the real colors in the demo (Clarifications), so the print carries that part of the risk too.
- **Local only.** Demo sessions run on the user's local stack. The agent never starts the dev
  servers, and the user restarts the backend after a switch.
- **Real player names stay.** The real league keeps its player names, including the 26 rows where
  the generator formed a real athlete's full name. Changing them is outside the user's decision.
- **Names to confirm.** The plan proposes the demo's conference, season and final-game names, and
  the user confirms them.
- **RED-56's part.** The clips and posts belong to RED-56. This issue delivers the means and the
  site preview.
- **Not here.** The site's own text and search keywords belong to RED-56 too.
