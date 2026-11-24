# Feature Specification: A news story's player opens his page

**Linear**: RED-103 (https://linear.app/redzonegame/issue/RED-103/noticias-clicar-no-jogador-abre-os-standings-dele)

**Feature Branch**: `lpansarini/red-103-noticias-clicar-no-jogador-abre-os`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "RED-103: Notícias: clicar no jogador abre os standings dele. Every player named in a news story becomes a link that opens a player screen with his season stats and his place among the league leaders."

## Original Issue

**RED-103: Notícias: clicar no jogador abre os standings dele**

Team RedzoneGame · project Modo Carreira · no milestone · label Feature · created 2026-11-10 ·
no comments.

> ## Contexto
>
> No feed de notícias (RED-16), o nome de um jogador numa notícia de atuação ou de recorde é só texto. O dono pediu que cada jogador seja um clique que mostre os standings dele.
>
> ## Escopo
>
> - Cada jogador citado numa notícia vira um link.
> - O link abre uma tela do jogador com as estatísticas da temporada e a posição dele entre os líderes da liga.
> - Tela nova: desenhar os artboards no canvas e mostrar ao dono antes do plan.
>
> ## Pronto quando
>
> - Clicar num jogador de uma notícia abre os standings dele.
> - A tela tem teste e medição de uso.

## Design source

Canvas "Redzone Boss Admin", page Carreira, block "Jogador nas notícias (RED-103)", drawn on
2026-11-23 from a seeded 8-week season of the 2026 rosters:

- `Player · página (RED-103)` (`Player.dc.html`): the player screen, desktop, dark theme.
- `Player · celular, tema claro (RED-103)` (`PlayerPhone.dc.html`).
- `News · jogador como link (RED-103)` (`NewsPlayerLink.dc.html`): the news card with the player's
  name as a link, at rest and on hover or focus.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Open a player from a news story (Priority: P1)

A coach reads the league news and sees "Jahmyr Gibbs rushes for 182 yards". The player's name is
a link; following it opens Jahmyr Gibbs's page.

**Independent Test**: On the news page, a performance and a record story show the player's name as
a link to his page; a result story has no player link.

**Acceptance Scenarios**:

1. **Given** a performance or record story, **When** the news page shows it, **Then** the player's
   name in the title is a link to that player's page, and the rest of the title is text.
2. **Given** a result or playoff story, **When** the news page shows it, **Then** it has no player
   link.
3. **Given** the news block on the HQ, **When** it shows a performance story, **Then** the whole item
   stays one link to the news page, as today.

### User Story 2 - See a player's season and his place among the leaders (Priority: P1)

The player page shows who he is (photo, number, position, team, age, season, college), his season
so far (games, scrimmage yards, touchdowns and the stat blocks of his position), his rank in the
league in each leader category of his position with the category's leader, and the news stories
about him.

**Independent Test**: Open the page of a running back after a few played weeks: it shows his
rushing and receiving stats, his rank in rushing and receiving yards and touchdowns out of the
players with that stat, and his news stories.

**Acceptance Scenarios**:

1. **Given** a running back with 898 rushing yards, 9th in the league, **When** his page opens,
   **Then** the rushing yards card reads 898, "9th", "9th of 64 players" and the leader's name and
   total.
2. **Given** a player with no stats yet this season, **When** his page opens, **Then** it shows who
   he is and says he has no stats this season yet, with no rank cards.
3. **Given** a player with news stories this season, **When** his page opens, **Then** they are
   listed newest first under "In the news".
4. **Given** a player id that does not exist, **When** his page is asked for, **Then** the game's
   not-found page is shown.

### Edge Cases

- A player who changed teams: the page shows his team in the current career, and the news keep the
  text they were written with.
- A player whose news was written in an earlier season: the page shows this season's stats and
  ranks, and only this season's news.
- Two players tied on a stat: they share the order the leaders view already uses (last name, first
  name, id), so the rank matches the Standings "Players" tab.
- A player with no photo: his number takes its place, as on the roster.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: In every performance and record story on the news page, the named player's name MUST
  be a link to his page; only the name is the link.
- **FR-002**: The player page MUST show the player's photo (or number), name, number, position,
  team, age, season in the league and college.
- **FR-003**: The player page MUST show his games played this season and his season stat blocks for
  his position group: passing for QBs, rushing and receiving for RBs, WRs, TEs and FBs, defense for
  defensive players, kicking for kickers and punting for punters.
- **FR-004**: The player page MUST show, for each leader category of his position group, his value,
  his rank among the players with that stat this season, how many there are, and the category
  leader with his total. The rank MUST match the order of the Standings "Players" tab.
- **FR-005**: The player page MUST list this season's news stories about him, newest first.
- **FR-006**: The player page MUST link back to the news and to the league leaders.
- **FR-007**: The page MUST be reachable only with a session, like the rest of the game, and MUST
  show the not-found page for an unknown player.
- **FR-008**: Opening a player page MUST be measured (see Measurement).

### Key Entities

- **Player page**: one player's identity, season stats, ranks among the leaders and news, for the
  career's current season.
- **Leader rank**: a player's position in one leader category, out of the players with that stat.

## Measurement _(mandatory)_

- Event `player_page_viewed` with `source` (`news` or `direct`) and the player's `position`, sent
  from the browser when the page opens; `feature_used` with a new feature `player.page`.
- A chart on the engagement dashboard: player pages viewed per week, by source.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of performance and record stories on the news page link their player to his page.
- **SC-002**: A player's rank on his page matches his place in the Standings "Players" tab in every
  category.
- **SC-003**: The player page opens with the same speed as the other career screens (under one
  second on the local stack after the first load).
- **SC-004**: Player page views show on the engagement dashboard after the merge.

## Assumptions

- "Standings dele" means the player's season stats and his place among the league leaders, as the
  issue's scope says.
- The page covers the career's current season; past seasons stay out of scope.
- The HQ news block keeps one link per item, since a link cannot sit inside another; the player
  link lives on the news page.
- The leaders rows on the Standings "Players" tab could also link to this page; that is left for a
  later issue unless the owner asks for it now.
