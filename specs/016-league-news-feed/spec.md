# Feature Specification: League news feed

**Linear**: RED-16 (https://linear.app/redzonegame/issue/RED-16/feed-de-noticias-da-liga)

**Feature Branch**: `lpansarini/red-16-feed-de-noticias-da-liga`

**Created**: 2026-11-09

**Status**: Draft

**Input**: User description: "RED-16: Feed de notícias da liga."

## Original Issue

**RED-16: Feed de notícias da liga**

Team RedzoneGame · project Modo Carreira · milestone Fase 3 · Cargo e imprensa · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Na referência, a Central mostra as notícias do dia (transferências, patrocínio, resultados) e tem
> uma página com todas elas. O Endzone não tem notícias.
>
> ## Escopo
>
> - Notícias geradas pelo servidor a partir dos eventos da liga: resultados marcantes, lesões,
>   contratações e trocas, recordes, demissões de técnicos e classificações para os playoffs.
> - Cada notícia tem data, tipo, título, texto e importância de 1 a 3.
> - As últimas aparecem na Central, e existe uma página com todas, filtrável por tipo.
> - O resumo da semana (RED-10) pode destacar as de importância 3.
>
> ## Pronto quando
>
> - Uma semana jogada gera notícias coerentes com o que aconteceu nos jogos.
> - A Central e a página de notícias mostram essas notícias.

## Design source

Both screens are new to the game, so they are drawn first as artboards on the Design canvas
"Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, page "Carreira"): the
Central's news block and the news page. The build follows them. They are shown to the owner before
`/speckit-plan`.

The artboards, on the "Carreira" page: `HqNews` (the Central's block, with its empty state),
`News` (the page, with the type filter and the empty state of a filter), and their phone versions
`HqNewsPhone` and `NewsPhone`. Importance 1 to 3 shows as three bars; "Top story" marks a 3 in the
Central; the player's own team's items carry a "Your team" chip.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A played week makes news (Priority: P1)

When a week is played, the league has news about what happened in it: results that stand out, big
performances and records, and the playoff picture. Every item reads like a headline with a short
text, and says what is true of the games the player's league just played.

**Why this priority**: without news there is nothing to show; the rest of the feature only displays
them.

**Independent Test**: play a week of a career and read the news it made: each one matches a game or a
number of that week, and a week with no standout game makes few or none.

**Acceptance Scenarios**:

1. **Given** a week in which a team won by 30 or more, **When** the week is played, **Then** there is
   a news item about that blowout, naming both teams, the score and the week.
2. **Given** a week with a game won in overtime, or by a team the standings rank far below its
   opponent, **When** it is played, **Then** there is a news item about the overtime win or the upset.
3. **Given** a player who passes for 400 yards, scores four touchdowns or reaches another record
   mark in a game, **When** the game is played, **Then** there is a news item naming the player and
   the number.
4. **Given** a team that clinches its division or a playoff berth, or is eliminated, **When** the week
   is played, **Then** there is a news item saying so, once.
5. **Given** a week that was already played, **When** its news is generated again (a retry, a fast
   forward over the same week), **Then** no item appears twice.

---

### User Story 2 - The Central shows the latest news (Priority: P1)

On the Central the player sees the latest news of the league, the most important first, each with
its type, headline and a short text, and a link to the whole list. News about the player's own team
is marked, so they can find it at a glance.

**Why this priority**: it is where the player looks first every week.

**Independent Test**: open the Central of a career with news; the latest items show in order of
importance and recency, and the link opens the news page.

**Acceptance Scenarios**:

1. **Given** news of a week, **When** the Central opens, **Then** it shows the latest items, importance
   3 first and then the most recent, up to a small fixed number.
2. **Given** an item about the player's team, **When** it shows, **Then** it carries the team's mark.
3. **Given** no news yet (a new career before its first week), **When** the Central opens, **Then** the
   block says there is no news yet, and the Central is otherwise unchanged.
4. **Given** a narrow screen, **When** the Central opens, **Then** the news block fits without
   horizontal scroll, at 1440 and 400 px.

---

### User Story 3 - A page with every news item, filtered by type (Priority: P2)

A news page lists all the news of the career's league, newest first, and lets the player show one type
at a time (results, performances, records, playoffs and the others the league makes).

**Why this priority**: the Central shows a few; the page is where the rest lives.

**Independent Test**: open the page, filter by a type, and see only that type; clear the filter and
see them all.

**Acceptance Scenarios**:

1. **Given** news of several weeks and types, **When** the page opens, **Then** it lists them newest
   first, with date, type, headline, text and importance.
2. **Given** a type chosen, **When** the filter is applied, **Then** only that type shows, and the
   page says which filter is on.
3. **Given** a long history, **When** the page opens, **Then** it loads a page of items and the
   player can ask for more, without a long wait.

---

### User Story 4 - The week's recap highlights the big news (Priority: P3)

The recap that opens after a week (RED-10) shows the importance 3 news of that week above or beside
the results, so the biggest stories of the week are the first thing read.

**Why this priority**: a nicety on top of the other stories; the recap works without it.

**Independent Test**: advance a week that made importance 3 news, and see them in the recap.

**Acceptance Scenarios**:

1. **Given** a week with importance 3 news, **When** its recap opens, **Then** those items show.
2. **Given** a week with none, **When** its recap opens, **Then** the recap is as it is today.

---

### Edge Cases

- A week with no game that stands out makes no news, never filler.
- A game that matches two rules (an upset that is also a blowout) makes one item, with the higher
  importance, not two.
- A team that clinches and wins its division in the same week makes the stronger item only.
- News about a player or team that later leaves the league or changes name keeps its text as written.
- The league's other games, not the player's, make news too: it is the league's feed, not the team's.
- Games the player watches live and games decided in the background make the same kind of news.
- Item types the league cannot make yet (injuries, signings and trades, coach firings) do not appear
  and are not faked; the types exist so they join when those events exist.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The server MUST generate news from what the league's games and standings did, once per
  played week, with no news invented that a game did not support.
- **FR-002**: Every news item MUST have a date, a type, a headline, a text and an importance of 1, 2
  or 3, and MUST say which teams, players and week it is about.
- **FR-003**: The first release MUST make news of these types: standout results (a blowout, an
  overtime win, an upset), standout performances and records, and the playoff picture (a clinch or an
  elimination). The type set MUST be extensible without changing what is stored.
- **FR-004**: Generating the news of a week twice MUST NOT create a second copy of any item.
- **FR-005**: One game or event MUST NOT make two items that say the same thing; it makes one, with
  the higher importance.
- **FR-006**: The Central MUST show the latest news, ordered by importance then recency, up to a fixed
  number, with the player's own team's items marked, and a link to the news page.
- **FR-007**: The Central MUST say there is no news when there is none, and MUST keep working without
  it.
- **FR-008**: A news page MUST list all the news of the player's league, newest first, filterable by
  type, loading in pages.
- **FR-009**: The week's recap SHOULD highlight the importance 3 news of that week.
- **FR-010**: News MUST be the same for every career in the same league, and a career MUST see only
  the news of the weeks it has played.
- **FR-011**: The Central block and the page MUST follow the artboards of the Design canvas, and work
  at 1440 and 400 px.
- **FR-012**: Opening the page, using the filter and following a Central item MUST be measured as the
  Measurement section says.
- **FR-013**: The change MUST NOT break the release running before the deploy: it adds storage and
  changes nothing the previous release reads.
- **FR-014**: Every rule that decides what makes news and how important it is MUST have a test, and
  the counts of items per week MUST sit in a band over a large sample of simulated weeks.

### Key Entities _(include if feature involves data)_

- **News item**: what happened, in words. Its date, week and season, its type, its headline and text,
  its importance, and what it is about: the teams, the players and the game.
- **News type**: a result, a performance or record, the playoff picture, and the types that come with
  later events (injuries, signings and trades, coach firings).
- **Importance**: 1 for color, 2 for a story, 3 for the biggest of the week.

## Measurement _(mandatory)_

- **Events**: `news_viewed` (browser): the page was opened, with `source` (`central` or `menu`) and the
  number of items shown; `news_filtered` (browser): a type was chosen, with `type`; `news_item_opened`
  (browser): a Central item was followed to the page, with `type` and `importance`.
- **Features**: a `news` entry in `featureCatalog.ts`, counted by `feature_used` when the page opens.
- **Charts**: on the career dashboard, news page views per day, the share of Central visits that
  follow a news item, and the filter's most used types.
- **Why**: it tells the owner whether players read the news at all and which types they want more of,
  which decides whether injuries, trades and firings should come next.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a sample of simulated weeks, every news item matches a game or a number of its week,
  and none repeats; a week with no standout game makes none.
- **SC-002**: A season of simulated weeks makes news in a band the plan sets from the NFL's own
  frequency of blowouts, overtimes, upsets, record games and clinches.
- **SC-003**: The Central shows its news block in no more than the time it shows the rest of the
  Central, and the page loads its first items in under one second on the local database.
- **SC-004**: At 1440 and 400 px the Central block and the page match their artboards, with no
  horizontal scroll.
- **SC-005**: Generating a played week's news a second time changes nothing.

## Assumptions

- The first release makes news only from events the league already has: game results, player stat
  lines and the standings and playoff picture. Injuries, signings and trades, and coach firings are
  not events the league makes yet (the injury status exists on a player, but nothing injures one; the
  market is RED-17, the coach's job is RED-14), so they wait for those issues and are not faked.
- The feed is the league's, the same for every career in it, with the player's own team's items
  marked; a feed only about the player's team is out of scope.
- News is written by the server as templates filled with real numbers and names; text written by a
  model is out of scope.
- The thresholds that make a game news (a margin, a stat line) and the importance of each are set in
  the plan from NFL frequencies and can be tuned like the rest of the calibration.
- The Central's block shows a small fixed number of items (five is the starting value).
- A news page is a new page in the game, reached from the Central; adding it to the header's
  navigation is a decision for the plan's design step.
- Out of scope: sponsor and transfer news, comments or reactions to news, and news the player writes.
