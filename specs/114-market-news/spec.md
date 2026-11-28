# Feature Specification: News for Trades, Signings and Renewals

**Linear**: RED-114 (https://linear.app/redzonegame/issue/RED-114/noticias-trocas-contratacoes-e-renovacoes)

**Feature Branch**: `lpansarini/red-114-noticias-trocas-contratacoes-e-renovacoes`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-114: Notícias: trocas, contratações e renovações. A trade between two teams, the signing of a relevant free agent and the renewal of a starter become news, with the players linked to their page (RED-103). It covers the AI's teams and the coach's team. A new filter on the feed for market news."

## Original Issue

**RED-114: Notícias: trocas, contratações e renovações**

Project: Modo Carreira · Labels: Feature · Milestone: none · no comments.

> ## Contexto
>
> O feed de notícias ([RED-16](https://linear.app/redzonegame/issue/RED-16/feed-de-noticias-da-liga)) deixou fora as notícias de transferência, porque o mercado ainda não existia. Hoje a liga tem free agency ([RED-17](https://linear.app/redzonegame/issue/RED-17/mercado-free-agency-trocas-draft-renovacoes-e-tela-de-cap)), trocas ([RED-104](https://linear.app/redzonegame/issue/RED-104/mercado-trocas-com-os-outros-31-times)) e renovações ([RED-105](https://linear.app/redzonegame/issue/RED-105/mercado-renovacao-de-contratos)), e nada disso vira notícia.
>
> ## Escopo
>
> - Uma troca entre dois times, a contratação de um agente livre relevante e a renovação de um titular viram notícia, com os jogadores linkados para a página deles ([RED-103](https://linear.app/redzonegame/issue/RED-103/noticias-clicar-no-jogador-abre-os-standings-dele)).
> - Vale para os times da IA e para o time do técnico.
> - Novo filtro no feed para as notícias de mercado.
>
> ## Pronto quando
>
> - Trocas, contratações e renovações relevantes aparecem no feed, com teste.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, taking the proposed default of the
issue's open questions, with the corrections the code forced (see "Findings in the code"). The
owner confirms or changes each one before `/speckit-plan`.

- Q: Which free agent signings are news? → A: A signing is news when the player would start for
  his new team at his position. That is the market's own rule, `startsAtPosition`, run on the
  team's active players at that position with the league's starter counts
  (`STARTERS_BY_POSITION`). The `isStarter` flag cannot be used, because a signing is saved with
  `isStarter` false. The item's importance comes from the player's overall rating, with a
  quarterback one step higher. The plan sets the rating thresholds. Depth signings, and the
  signings that only fill a roster to its minimum or its required kicker and punter (spec 017's
  fillers), are not news. Decided unattended; owner to confirm.
- Q: Which renewals are news? → A: The player is a starter (`isStarter`) and his overall rating
  reaches a threshold the plan sets, so the offseason makes a bounded number of items. A cap per
  offseason, also set by the plan, holds the count when many starters pass the threshold; the
  highest-rated come first. Decided unattended; owner to confirm.
- Q: When does a move reach the feed? → A: At the next week close, like every other item. The item
  carries the week the move was made in, and the news page only lists weeks already closed. A move
  made outside a played week (after the season's last game, or before week 1 closes) carries week
  0, shows as "Offseason", and is listed as soon as the season it belongs to is open. Decided
  unattended; owner to confirm.
- Q (plan): Can the signing items of one write be capped? → A: Yes, at 6 per write, the band
  SC-002 needs (measured worst case 7); the most important are kept. FR-003 reads "relevant and
  within the cap". The coach's moves made while the stored week is 1 count as "Offseason" (week 0),
  because the stored week cannot tell before the first kickoff from after it. Thresholds: signing
  news from rating 84 (quarterback +4), renewal news for starters from 88, at most 12 per offseason.
  Decided unattended; owner to confirm.

## Design source

The Design canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, page
"Carreira"), version 78:

- `News · mercado (RED-114)` (`NewsMarket.dc.html`) and `News · mercado (phone) (RED-114)`
  (`NewsMarketPhone.dc.html`): the "Market" chip chosen after Playoffs, an "Offseason" group, a
  trade card with both logos and two linked players, signings and renewals with one linked player,
  and a "Your team" item. New for this issue.
- `News` and `NewsPhone` (RED-16): the rest of the page, unchanged.
- `News · jogador como link (RED-103)` (`NewsPlayerLink.dc.html`): the player link style, reused
  for every player a market headline names.
- `HqNews` and `HqNewsPhone` (RED-16) are not a source: RED-128 moved the Central's "League news"
  block off the Central, and the Central no longer shows news items (Findings in the code).

## Findings in the code

What the spec builds on, read on 2026-11-28 on `origin/main` (`24f934d0`). The first three
correct the issue's draft.

- **No news block on the Central.** RED-128 moved "League news" to the News tab:
  `hqContent.test.tsx` lists it among `MOVED_HEADINGS`, and `components/hq` has no news block. The
  Central's only news is the week recap's importance 3 items
  (`weekRecap/components/recapHighlights/recapHighlights.tsx`, `loadWeekHighlights`). The News page
  (`app/play/news/page.tsx`, `newsScreen.tsx`) and the player page's "In the news"
  (`playerScreen/components/playerNews/playerNews.tsx`) are where items show.
- **`news_item_opened` does not exist.** `eventProperties.ts` and `eventCatalog.ts` have
  `news_viewed`, `news_filtered` and `player_page_viewed`; the Central's followed-item event went
  with the block. The draft's chart from that event cannot be built.
- **A renewal is agreed after the final, not before it.** `validateRenewal` accepts an offer only
  when the season's status is `completed`. `offerRenewal` saves it on the row (`renewalSalary`,
  `renewalYears`), and `runOffseason` applies it when the coach starts the next season
  (`planCoachExpirations`, mode `decided`). Without a decision (fast forward), mode `automatic`
  renews the coach's expiring contracts like every other team's.
- **The AI renews every expiring contract, not only starters' ones.** `planOffseason` runs
  `renewContract` for every player under contract whose contract ends and who does not retire.
  `OffseasonPlayer` carries `isStarter` and the rating, so the offseason can tell the starters.
- **The news feed.** Table `league_news` (`packages/database/src/schema/leagueNews.ts`): season,
  week, a free-text `type` (a new kind needs no migration), importance 1 to 3, title, body,
  `teamIds`, `playerIds`, and a unique `dedupeKey` (`<seasonId>:<week>:<type>:<subject>`) that makes
  a second write add nothing. `insertNews` (`repositories/news/newsRows.ts`) writes with
  `onConflictDoNothing`. `generateWeekNews` runs inside `advanceSeasonWeek`, once per closed week.
  The News page lists `week <= currentWeek - 1` (`loadNewsPage`), so a week 0 item of a season at
  week 1 already shows. `NEWS_TYPES` (`packages/shared/src/types/news.ts`) is the type set;
  `NEWS_TYPE_LABELS` and `NEWS_FILTER_LABELS` (`game/lib/news/newsTypeLabels.ts`) are exhaustive
  records over it, and `readNewsQuery` and `NewsFilters` read the same set.
- **Where the moves happen.**
  - Trades: `applyTrade` (`services/trade/applyTrade.ts`), for a coach's trade and for the coach
    accepting an AI proposal (`answerTradeProposal`); `career_trades` keeps the week and the
    players. `runWeekTrades` only proposes to the coach and expires proposals; the AI's teams never
    trade with each other, so every trade has the coach's team.
  - Signings: the coach's `makeOffer` and the AI's `runAiMarket`, which runs at each week close
    (`runWeekMarket`) and when the draft completes (`completeDraft`, season already the next one).
    `signPlayer` and `signPlayers` update `career_players`; there is no log of signings, and
    `isStarter` is saved false.
  - Renewals: `runOffseason` (`services/offseason/runOffseason.ts`), which knows each player's
    contract before and after in `changes`, and opens the next season with `openNextSeason`.
- **Week 0 is free.** Nothing in `league_news` forbids it, and `groupNewsByWeek`, `NewsCard`,
  `playerNews.tsx` and the News page title print the week as "Week {n}".
- **One player link per headline.** `NewsTitle`
  (`newsScreen/components/newsTitle/newsTitle.tsx`) links only `players[0]`. A trade headline that
  names two players needs a link for each.
- **The old release.** `toHubNewsItem` casts `type` to `NewsType` and the labels are looked up by
  it, so a release that does not know `market` reads an unknown type; it must not fail on it.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A trade makes news (Priority: P1)

When a trade is completed, the league feed has an item about it: which teams traded, which players
went each way, and the week. Every player the headline names is a link to his page.

**Why this priority**: a trade is the market move that changes two teams at once; it is the story
the feed misses most.

**Independent Test**: complete a trade in a career, close the week, and read the feed: one item
names both teams and the players each one received, and the players' names open their pages.

**Acceptance Scenarios**:

1. **Given** the coach's trade with another team, proposed by the coach or accepted from the other
   team's proposal, **When** the week closes, **Then** the feed has one market item naming both
   teams and the players each one received, with the "Your team" mark.
2. **Given** a market item about a trade, **When** the news page shows it, **Then** each player its
   headline names is a link to that player's page, and the rest of the headline is text.
3. **Given** a trade proposal that was declined or expired, **When** the week closes, **Then** it
   makes no news.
4. **Given** a trade that moves many players, **When** its item is written, **Then** the headline
   names the most valuable player each team receives and the text lists every player.

---

### User Story 2 - A relevant free agent signing makes news (Priority: P1)

When a team signs a free agent who matters to it, the feed says so: the player, his position, the
team and the contract's length. A depth signing is not news.

**Why this priority**: the AI's teams sign free agents every week; without news the coach cannot see
how the league around him changes.

**Independent Test**: close a week in which the AI's teams signed free agents, and read the feed:
the relevant signings are there, naming player and team, and the depth signings are not.

**Acceptance Scenarios**:

1. **Given** an AI team that signs a relevant free agent at the week close, **When** the week is
   closed, **Then** the feed has a market item naming the player, his position and the team, and the
   player's name links to his page.
2. **Given** the coach signs a relevant free agent, **When** the week closes, **Then** the item reads
   like any other signing and carries the "Your team" mark.
3. **Given** a signing that is not relevant, including a roster filler, **When** the week closes,
   **Then** it makes no news.
4. **Given** the AI's signings made when the draft completes, **When** the coach opens the feed
   before week 1, **Then** the relevant ones are there under "Offseason".

A signing is relevant as the Clarifications define: the player would start for his new team at his
position.

---

### User Story 3 - A starter's renewal makes news (Priority: P2)

When a team keeps a starter whose contract was ending, the feed says so: the player, the team and
the new contract's length.

**Why this priority**: renewals happen once a year, in the offseason; they matter less week to week
than trades and signings.

**Independent Test**: start the next season of a career, and read the feed before week 1: the
relevant renewals of the teams are there, under "Offseason".

**Acceptance Scenarios**:

1. **Given** an AI team's starter whose contract ends and is renewed when the next season opens,
   **When** the season opens, **Then** the feed has a market item naming the player, the team and
   the years, if the renewal is relevant.
2. **Given** the coach agreed a renewal for one of his starters after the final, **When** the next
   season opens, **Then** the feed has an item about that renewal, with the "Your team" mark.
3. **Given** a bench player whose contract ends, a player who leaves for free agency, or a player
   who retires, **When** the next season opens, **Then** no renewal item is written for him.

A renewal is relevant as the Clarifications define: a starter whose rating reaches the plan's
threshold, within the plan's cap per offseason.

---

### User Story 4 - The feed filters market news (Priority: P2)

The news page has a "Market" filter chip next to the others. It shows only trades, signings and
renewals.

**Why this priority**: the issue asks for it, and the page already filters by type; it is a small
change once the items exist.

**Independent Test**: open the news page of a career with market news, choose "Market", and see only
market items; choose "All" and see every type.

**Acceptance Scenarios**:

1. **Given** the news page, **When** it opens, **Then** the filter row reads All, Results,
   Performances, Records, Playoffs and Market.
2. **Given** "Market" chosen, **When** the page shows, **Then** only market items are listed,
   newest first, and the chip shows as chosen.
3. **Given** a season with no market news yet, **When** "Market" is chosen, **Then** the page shows
   its existing empty state for a filter ("No news of this type yet.").

---

### Edge Cases

- Writing a week's news, or opening a season, twice (a retry, a fast forward) adds no second copy of
  any market item.
- A player who signs and is traded in the same season has one item for each move; both keep the
  team they named when they were written.
- A player named in a market item shows it under "In the news" on his page (RED-103), like any other
  item that names him, with "Offseason" where a week-0 item would show "Week 0".
- A market item of importance 3 shows in the week's recap, like any other item of importance 3. A
  week-0 item has no week recap, so it never shows there.
- The Central shows no news items (RED-128); a market item reaches the player through the News tab
  and the player page.
- The coach's own moves are news, as the issue asks. A trade always involves the coach's team,
  because the AI's teams do not trade with each other (RED-104).
- Released players, draft picks, roster fillers and pending, declined or expired trade proposals
  make no news.
- A fast forward that renews the coach's contracts automatically treats those renewals like an AI
  team's.
- A signing the AI makes at a week close, and the same week's game news, are separate items; the
  game news' own cap per week does not count them.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The league feed MUST gain one news type, `market`, covering completed trades,
  relevant free agent signings and relevant renewals. The types the feed already makes stay as they
  are, and no migration is needed (the type is text).
- **FR-002**: Every completed trade MUST make one market item naming both teams and the players each
  team received. Declined and expired proposals MUST NOT make news.
- **FR-003**: A free agent signing MUST make a market item when it is relevant, as the
  Clarifications define, whether an AI team or the coach signed him. Roster fillers MUST NOT.
- **FR-004**: A renewal MUST make a market item when it is relevant, as the Clarifications define,
  whether it is an AI team's renewal or the coach's, and the number of items one offseason makes
  MUST be bounded by the plan's cap.
- **FR-005**: Every market item MUST have the feed's fields (week, type, headline, text, importance
  1 to 3) and MUST list the teams and players it is about, so the "Your team" mark and the player
  page pick it up.
- **FR-006**: The importance of a market item MUST follow from the players it moves, by their
  overall rating and position, with thresholds the plan sets.
- **FR-007**: On the news page, every player a market headline names MUST be a link to his page; a
  headline MUST name at most the most valuable player each team receives, and the text MUST name
  the rest. This changes `NewsTitle`, which links one player today.
- **FR-008**: A move MUST carry the week it was made in, and reach the feed when that week closes.
  The coach's moves are written like the AI's, from the move itself.
- **FR-009**: No market move MUST be lost between two seasons: moves made after the final, in the
  offseason and at the draft show in the feed of the season the coach plays next, as week-0 items.
  The plan decides how a move made after the final is held until that season opens; the coach's
  trades are in `career_trades`, and a signing has no log today.
- **FR-010**: An item with week 0 MUST show "Offseason" where other items show their week number, on
  the news page, in its week groups and on the player page.
- **FR-011**: Writing the market news of a week or of an offseason twice MUST NOT create a second
  copy of any item (the `dedupeKey`).
- **FR-012**: The news page MUST offer a "Market" filter chip after the existing ones, with the same
  behaviour and measurement as the others; the type's label and filter label are added to
  `newsTypeLabels.ts`.
- **FR-013**: Every rule that decides whether a move is news and how important it is MUST have a
  test, and the number of market items per closed week and per offseason MUST sit in a band over a
  large sample of simulated seasons (the way `seasonNews.simulation.test.ts` does for game news).
- **FR-014**: The change MUST NOT break the release running before the deploy: market items are rows
  of the existing feed, and a market item read by the previous release MUST NOT make its news page,
  player page or week recap fail.

### Key Entities _(include if feature involves data)_

- **Market item**: a news item of type `market` about one move: a trade, a signing or a renewal. It
  names the teams and players, and keeps the text it was written with.
- **Move**: what the market did. A trade (two teams, the players each received), a signing (a free
  agent, the team, the contract) or a renewal (a player, his team, the new contract).
- **Relevance**: the rule that decides whether a signing or renewal is news, from the player's role
  on his team and his overall rating.

## Measurement _(mandatory)_

- **Events**: no new event. `news_filtered` already carries `type`, typed from `NewsType`, so it
  gains the value `market` with the type set. `player_page_viewed` with `source: 'news'` already
  counts the player links, and `news_viewed` the page's openings.
- **Features**: no new entry; the news page is already counted by `feature_used` (`news`).
- **Charts**: the engagement dashboard's `news_filters_by_type`
  (`lib/analytics/dashboards/engagementDashboard.ts`) breaks `news_filtered` by `type`, so the
  Market filter shows with no change. The draft's second chart, from `news_item_opened`, is
  dropped: that event no longer exists (Findings in the code), and the Central no longer lists
  items.
- **Why**: it tells the owner whether players look for market news at all, by how often they choose
  "Market" against the other types, which decides whether the market deserves more news (releases,
  the draft) or a block of its own. A finer read of market items opened would need a new event on
  the card, which the issue does not ask for.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a sample of simulated seasons, every completed trade makes exactly one market item,
  and every market item matches a move the career really made.
- **SC-002**: The number of market items per closed week and per offseason sits in a band the plan
  sets: a handful per week, never dozens, and no more than the cap per offseason.
- **SC-003**: 100% of the players a market headline names on the news page link to their page.
- **SC-004**: The "Market" filter shows only market items, and the page loads its first items as
  fast as it does today (under one second on the local database).
- **SC-005**: Writing a closed week's or an offseason's news a second time changes nothing.

## Assumptions

- Market news is written by the server from the moves the career's market made, as templates filled
  with real names and numbers, like the rest of the feed. Text written by a model is out of scope.
- The feed is the career's season feed (`league_news` is per season, and a career's seasons are its
  own), so the AI's moves and the coach's are in the same feed, the coach's marked "Your team".
- One type, `market`, covers the three kinds of move; the issue asks for one filter, and the kind of
  move reads from the headline.
- The AI's teams only trade with the coach (RED-104); AI-to-AI trades do not exist and are not
  faked.
- The AI's offseason renewals are the automatic ones the offseason already makes; the coach's are
  the ones he agreed after the final (RED-105) or, in a fast forward, the automatic ones.
- The week-0 convention needs no schema change; the plan checks that no reader assumes a week of 1
  or more (the recap, the player page, the News page's groups).
- Out of scope: news about released players, the draft, waived players and trade proposals that did
  not complete, a market block on the Central, and a new event for a market item opened.
