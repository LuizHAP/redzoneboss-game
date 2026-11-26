# Feature Specification: Central With Less Scrolling, Blocks on the Right Tabs

**Linear**: RED-128 (https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas)

**Feature Branch**: `lpansarini/red-128-central-menos-rolagem-blocos-nas-abas`

**Created**: 2026-11-26

**Status**: Clarified (owner answers of 2026-11-26)

**Input**: User description: "RED-128: Central: menos rolagem, blocos nas abas certas. The Central (/play/dashboard) has too much below the fold. Much of it could live in other tabs. The Central should show what matters this week at first sight, with little scrolling, and the rest should go to the tab where it already makes sense, losing no information."

## Original Issue

**RED-128: Central: menos rolagem, blocos nas abas certas**

State: In Progress · Team RedzoneGame · no project, no milestone, no labels · no comments.

> A Central (/play/dashboard) tem muita coisa para baixo no scroll. Boa parte poderia estar em outras abas.
>
> Pedido do dono (2026-11-26): "faça uma spec para melhorar a home do dashboard, tem muita coisa pra baixo no scroll, e poderia ta em outras abas".
>
> Hoje a coluna do meio empilha, abaixo do card do jogo da semana: resumo da offseason, Around the League, notícias, emprego, propostas de troca, renovações, draft, mercado, coletiva e resultados recentes. A coluna da direita tem honras da temporada, quadro de playoffs, tabela da divisão e calendário. Várias dessas coisas já têm aba própria na barra da carreira (Roster, Schedule, Standings, News, Job, Market, Draft, Renewals).
>
> Objetivo: a Central mostra de cara o que importa nesta semana, com pouca rolagem, e o resto vai para a aba onde já faz sentido, sem perder nenhuma informação.

## Clarifications

### Session 2026-11-26

Three questions were open in the first draft. The owner answered them on 2026-11-26; each answer is an
owner decision and is written into the requirement it settles.

- Q: Move the blocks to the existing tabs of the career bar, or split the Central into sub-tabs
  inside it? → A: Move them to the existing career tabs. No sub-tabs inside the Central. The board
  "Central · alternativa com abas internas (RED-128)" is rejected. (FR-001)
- Q: Make News and Job tabs of the career bar, or keep links to them on the Central? → A: News and
  Job become tabs of the career bar; they are no longer reachable only from the Central. (FR-013)
- Q: Keep the press conference on the Central, or send it to News or Job? → A: It shows on the
  Central only while it is pending. After it is answered, the answer and its effect are recorded on
  the Job page. (FR-008, FR-009)
- The owner also approved the artboards as they are (Design source).

### Session 2026-11-26 (owner request)

- Q: Who sees and may use the game's development tools (Change Team, Reset Season, Start season,
  Generate playoffs)? → A: "dev tools só pra admin": only admin accounts, and never in production.
  (FR-018)

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), version 68, page "Carreira", right of "Menu da conta · What's new (RED-121)": "Central · hoje (RED-128)" (CentralToday.dc.html, the page as it is), "Central · proposta (RED-128)" (CentralProposal.dc.html), "Central · proposta, celular, tema claro (RED-128)" (CentralProposalPhone.dc.html), "Central · alternativa com abas internas (RED-128)" (CentralAlt.dc.html, the FR-001 alternative, rejected) and "Schedule · recebendo o calendário do time (RED-128)" (ScheduleReceiving.dc.html). Approved by the
owner on 2026-11-26, as they are. The board "Central · alternativa com abas internas (RED-128)"
(CentralAlt.dc.html) is **rejected** by the owner (FR-001): the blocks move to the existing career
tabs, not to sub-tabs inside the Central. It stays on the canvas as the record of the option not
taken.

## What the code does today

- The Central is `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.tsx`,
  rendered by `hqPage.tsx` from `useCareer()` (the career snapshot, `HubSnapshot` in
  `packages/shared/src/types/hub.ts`). From `lg` it has three columns (`1fr 2.4fr 1.15fr`); below
  `lg` the columns dissolve into one flex column ordered by `order-*` classes.
  - Left: `TeamCard`, `RosterPulse`.
  - Middle: `WeekGameCard`, `OffseasonSummary` (only when `snapshot.offseason`), `AroundTheLeague`,
    `NewsBlock`, `JobBlock`, `TradeProposalsBlock` (when `snapshot.tradeProposals`), `RenewalsBlock`
    (when `snapshot.renewals`), `DraftBlock` (when `snapshot.draft`), `MarketBlock`, `PressBlock`
    (when `snapshot.press`), `RecentResults`.
  - Right: `SeasonHonors` (when `seasonResult`), `PlayoffPicture` (when `playoffs`),
    `DivisionTable`, `TeamCalendar`.
  - Below the columns: `SeasonBracket` (when the page read a bracket).
  - The recap of the week just closed (`WeekRecap`) opens over the page; it is not a block.
- The career bar is `components/career/careerBar/careerBar.tsx` with
  `components/careerTabs/careerTabs.tsx`. The first tab is labelled **HQ** (the issue calls it the
  Central). The tabs are HQ, Roster, Schedule, Standings, Market, plus Renewals (only while
  `snapshot.renewals` exists) and Draft (only while `snapshot.draft` exists).
- **News and Job are not tabs.** `/play/news` and `/play/job` are in `careerPaths.ts`, so the bar
  shows on them, and the HQ tab lights up there (`alsoActiveOn`). Both pages have a "← HQ" back link.
  The only ways in are the Central's `NewsBlock` and `JobBlock` links
  (`newsAddress({ from: 'central' })`, `gamePaths.job`).
- **The press conference has no tab or page.** `PressBlock` is the only place to answer it
  (`answerPress` Server Action); `snapshot.press` is the pending question or the latest answered one.
  An unanswered question expires when the next game is played.
- **`RecentResults` and the Results tab of `TeamCalendar` show the same `snapshot.results`** (the
  last 5 games). Both are on the Central today.
- Where the pending states come from:
  - press: `snapshot.press.status === 'pending'`;
  - trade offers: `snapshot.tradeProposals` (`count`, `proposals`, `window`), only while trades are
    open;
  - renewals: `snapshot.renewals.leaving` (players who go to free agency if not renewed), only while
    the season is complete;
  - draft: `snapshot.draft.state` (`waiting`, `on_clock`, `complete`), until week 1 is played;
  - roster over the limit: `snapshot.draft.rosterOver` (`active`, `limit`), set only when the draft
    is complete and the team has not been trimmed (`loadDraftBlock.ts`). Today only `DraftBlock` says
    it; the Roster page shows "Active n of m allowed" but no warning;
  - job: `snapshot.job.status` (`secure`, `stable`, `pressure`, `hot_seat`).
- Every link in the blocks goes through `HqLink`, which sends `feature_used` with a `central.*`
  feature (`featureCatalog.ts`). Today's Central features: `central.division_table`,
  `central.roster_pulse`, `central.team_calendar`, `central.no_games`, `central.offseason_summary`,
  `central.bracket`, `central.news`, `central.job`, `central.market`, `central.draft`,
  `central.renewals`, `central.trade_proposals`, plus `central.simulate_rest` and
  `central.watch_games` on the week card.
- The site's home shows `public/hqPreview.webp`, a capture of the Central taken from the demo league
  (`docs/DEMO_LEAGUE.md`). It shows the layout this spec changes.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See this week at first sight (Priority: P1)

A coach opens the Central. Without scrolling, on a desktop, they see the week's game card with its
action (Play, Resume, Draft first, advance, the playoff choices), the "Your decisions" strip and
their division table. The rest of the old stack is not there.

**Why this priority**: this is the issue's goal. Everything else supports it.

**Independent Test**: render the Central from a mid-season snapshot with a press question, trade offers and the job warning pending and
check which blocks are present; open it at 1440×900 in the browser and check that the three areas
are inside the first screen.

**Acceptance Scenarios**:

1. **Given** a regular-season week with a game to play, **When** the Central opens at 1440×900,
   **Then** the week card, the decisions strip and the division table are visible with no scroll.
2. **Given** the same snapshot, **When** the Central renders, **Then** Around the league, league
   news, job security, trade offers, renewals, draft, market, recent results, the calendar and the
   roster pulse are not on it.
3. **Given** a 390 px wide phone, **When** the Central opens, **Then** the week card is first and
   the decisions strip comes right after it.

---

### User Story 2 - Know what waits on me and go straight to it (Priority: P1)

The strip "Your decisions" lists only what waits on the coach, one row each, with a link to the tab
that handles it. A coach with nothing pending sees one quiet line instead.

**Why this priority**: the moved blocks were also the coach's to-do list. Without the strip the
Central would hide the things that expire (a press question, a trade offer, a draft pick).

**Independent Test**: render the Central with each pending state alone and then all at once; each
row appears only for its state, links to the right address and sends its `feature_used`.

**Acceptance Scenarios**:

1. **Given** `snapshot.tradeProposals.count` is 2, **When** the Central renders, **Then** a row says
   2 trade offers wait and links to the Market's Trades tab.
2. **Given** the draft state is `on_clock`, **When** the Central renders, **Then** a row says the
   coach is on the clock and links to the Draft tab; given `waiting` it says the draft is up next.
3. **Given** `snapshot.renewals.leaving` is 3, **Then** a row says 3 players are to renew and links
   to Renewals; at 0 there is no row.
4. **Given** `snapshot.draft.rosterOver` is `{ active: 56, limit: 53 }`, **Then** a row says the
   roster must be cut from 56 to 53 before week 1 and links to the Roster.
5. **Given** nothing is pending, **Then** the strip shows one line saying nothing waits on the
   coach.
6. **Given** the coach clicks a row, **Then** `feature_used` is sent with that row's feature and the
   page opens.

---

### User Story 3 - The moved information is where the coach expects it, nothing lost (Priority: P2)

Every block that left the Central has a home on a screen of the career bar. Where that screen did
not show the same information, it now does.

**Why this priority**: the issue says no information is lost. It is P2 because the Central is
useful without it, but it cannot ship without it.

**Independent Test**: for each row of the block table (FR-012), render the destination screen with a
snapshot and assert the information is on it.

**Acceptance Scenarios**:

1. **Given** the coach opens Schedule, **Then** the league's games of the current week are there
   (they are today, under "Other games") and so is their own calendar: upcoming games and results.
2. **Given** the coach opens Roster, **Then** the team OVR and the top players are there, with the
   payroll and the counts it already shows.
3. **Given** the coach opens News or Job from the career bar, **Then** the page opens and the bar
   marks it as the current tab.
4. **Given** the coach answered a press question, **When** they open Job, **Then** the answer and its
   effect on the three meters are shown (FR-009).

---

### User Story 4 - Season phases still show up on the Central while they apply (Priority: P2)

The offseason summary, the season's honors, the playoff picture and the bracket stay on the Central
while they exist, and leave when the phase passes. They are not part of the "no scroll" target: they
replace the quiet weeks' space.

**Why this priority**: they are what matters this week during those weeks.

**Independent Test**: render a snapshot per phase (`offseason`, `playoffs`, `seasonResult`, bracket)
and check the block is there; render a regular-season snapshot and check none is.

**Acceptance Scenarios**:

1. **Given** `snapshot.seasonResult` is set, **Then** the honors block is on the Central.
2. **Given** `snapshot.playoffs` is set, **Then** the playoff picture is on the Central.
3. **Given** neither is set, **Then** neither is on the Central.

---

### Edge Cases

- No season yet (`HqNoSeason`), loading (`HqSkeleton`) and error (`HqError`): the skeleton matches
  the new layout; the other two are unchanged.
- A team without a game (bye, out of the playoffs, season complete): the week card keeps its own
  states, buttons and links; only what is around it changes.
- Several decisions at once (press, trades, draft, roster over the limit): the strip grows by one row
  each, in a fixed order (FR-006), and still sits above everything but the week card.
- A decision that clears while the Central is open (an offer answered on another tab, the draft
  ends): the row disappears on the next snapshot, with no stale link.
- A deep link to a removed block's address does not exist (the blocks had none); old links to
  `/play/news?from=central` still open the News page.
- Draft and Renewals tabs exist only while their data does, so their rows exist only then too.
- The offseason summary and the draft overlap in time with the first weeks of a season: all rules
  hold when both apply.

## Requirements _(mandatory)_

### Functional Requirements

**What the Central keeps**

- **FR-001**: The Central MUST show, while they apply: `WeekGameCard`, `TeamCard`, `DivisionTable`,
  the "Your decisions" strip, and the season-phase blocks `OffseasonSummary`, `SeasonHonors`,
  `PlayoffPicture` and `SeasonBracket`. It MUST NOT show `AroundTheLeague`, `NewsBlock`, `JobBlock`,
  `TradeProposalsBlock`, `RenewalsBlock`, `DraftBlock`, `MarketBlock`, `RecentResults`,
  `TeamCalendar` or `RosterPulse`. The removed blocks MUST go to the existing tabs of the career bar
  (FR-012); the Central MUST NOT get sub-tabs or any second level of navigation. _Owner decision,
  2026-11-26._
- **FR-002**: On a desktop (from `lg`), at 1440×900, the week card, the strip and the division table
  MUST be fully visible with no scroll, in a regular-season week with a press question, trade offers and the job warning pending. The
  layout of the columns follows the artboards.
- **FR-003**: Below `lg`, the order MUST be: week card, strip, team card, division table, then the
  phase blocks. The strip never moves below the team card.
- **FR-004**: The week card's behaviour MUST NOT change: Play, Resume, "Draft first", advance, the
  playoff choices, the recap of the closed week and their events (`week_advanced`, `game_started`,
  `week_recap_viewed`).

**The decisions strip**

- **FR-005**: The strip MUST list one row per pending state, and only pending ones:

  | Row               | Shows when                               | Says                                                          | Links to                         | Feature (`feature_used`)       |
  | ----------------- | ---------------------------------------- | ------------------------------------------------------------- | -------------------------------- | ------------------------------ |
  | Press conference  | `press.status === 'pending'`             | the question is waiting, expires when the next game is played | answered on the Central (FR-008) | `press_conference` (on answer) |
  | Trade offers      | `tradeProposals.count > 0`               | the number waiting and the weeks to the deadline              | `marketAddress('trades')`        | `central.trade_proposals`      |
  | Renewals          | `renewals.leaving > 0`                   | the number to renew                                           | `gamePaths.renewals`             | `central.renewals`             |
  | Draft             | `draft.state` is `on_clock` or `waiting` | "On the clock", "Up next" or "In progress"                    | `gamePaths.draft`                | `central.draft`                |
  | Roster over limit | `draft.rosterOver !== null`              | "Roster at 56: cut down to 53 before week 1"                  | `gamePaths.roster`               | new, `central.roster_cut`      |
  | Job on the line   | `job.status` is `pressure` or `hot_seat` | the status and what the owner, fans and locker room meters do | `gamePaths.job`                  | `central.job` (kept)           |

- **FR-006**: The rows MUST come in this order: press conference, draft, roster over limit, trade
  offers, renewals, job. The order puts first what expires soonest (the press question expires with
  the next game; the draft blocks week 1).
- **FR-007**: When no row applies, the strip MUST show one line saying nothing waits on the coach, so
  the layout does not jump.
- **FR-008**: The pending press question MUST be answerable on the Central, in the strip's area,
  with the four answers and the same text, validation and error message as today (`PressBlock`,
  `answerPress`). Whether it shows open or as a row that opens in place is the artboards' call.
  After it is answered, it leaves the Central (FR-009 keeps its record). The press conference has no
  tab: it shows on the Central only while it is pending, and is not moved to News or Job. _Owner
  decision, 2026-11-26._
- **FR-009**: The Job page MUST show the latest press conference: its question, the answer chosen and
  its effect on the three meters (`PressAnsweredPanel`), so the Central's "answered" state is not
  lost.
- **FR-010**: A row MUST be a link (or a button for the press question) reachable by keyboard, with a
  tap target of at least 44 px on a phone, and MUST send its `feature_used` on the click.
- **FR-011**: The Job row (FR-005) is a warning, not a decision, and MUST show only at `pressure` or
  `hot_seat`. At `secure` and `stable` the Central says nothing about the job.

**Where the rest goes**

- **FR-012**: Every removed block MUST have its information on the destination below. "To add" means
  the screen does not show it today and the build adds it:

  | Block (Central today)                                                 | Destination                                  | Already there / to add                                                                                                                                                                                                                                                                                                      |
  | --------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `AroundTheLeague` (this week's league games)                          | Schedule, "Other games" of the selected week | Already there: Schedule opens on the current week (`defaultScheduleWeek`) with every other game, its score, status, live count and final count (`scheduleView.tsx`). In the playoffs the Playoffs tab opens first and shows the round's games in the bracket; the plan checks that the live and final counts survive there. |
  | `RecentResults` (last 5)                                              | Schedule, the calendar added below           | To add through `TeamCalendar` (Results tab). It is the same data as the calendar's Results tab, so the block goes and the information stays.                                                                                                                                                                                |
  | `TeamCalendar` (upcoming, results)                                    | Schedule, Regular Season tab                 | To add: the card moves as it is, with its Upcoming and Results tabs. Its "Full schedule" link goes, as the card is already on that page.                                                                                                                                                                                    |
  | `NewsBlock` (5 top stories)                                           | News                                         | Already there: the page lists every story, with filters and paging, newest first. The five most important are on it.                                                                                                                                                                                                        |
  | `JobBlock`                                                            | Job                                          | Already there: three meters with deltas, status pill, goal, wins against expected (`JobGoalCard`), history with the factors per week.                                                                                                                                                                                       |
  | `TradeProposalsBlock`                                                 | Market, Trades tab                           | Already there: `TradeProposalList` and `TradeDeadlineStrip` (the offers, expiry and the deadline).                                                                                                                                                                                                                          |
  | `RenewalsBlock`                                                       | Renewals                                     | Already there: `CapStrip` (payroll, cap space, contracts ending, renewed of total, will leave) and the expiring list. The best player leaving: the plan checks the list shows the asking price; adds it if not.                                                                                                             |
  | `DraftBlock`                                                          | Draft                                        | Mostly there: header with state and picks made of total, big board, my picks, rookie class. The plan checks the rookies signed, the rookie payroll and the top pick for a complete draft, and adds what is missing. The roster-over-limit note is in the strip (FR-005).                                                    |
  | `MarketBlock` (cap space, free agents)                                | Market, Cap tab and Free agents tab          | Cap space, payroll, floor and the window pill are there (`PayrollSection`, `MarketHeader`). The free agents' total: the plan checks the list shows it and adds it to the Free agents tab header if not.                                                                                                                     |
  | `RosterPulse` (OVR, players, top 3, payroll)                          | Roster                                       | Payroll bar and the counts are already there (`RosterSummary`, `PayrollBar`). To add: the team OVR (`roster.averageOverall`) and the top players by overall.                                                                                                                                                                |
  | `PressBlock`                                                          | Central while pending; Job after             | To add on Job: the latest press conference (FR-009).                                                                                                                                                                                                                                                                        |
  | `OffseasonSummary`, `SeasonHonors`, `PlayoffPicture`, `SeasonBracket` | Central while the phase applies              | Stay. Their links to Roster and Schedule stay.                                                                                                                                                                                                                                                                              |
  | `DivisionTable`, `TeamCard`, `WeekGameCard`                           | Central                                      | Stay.                                                                                                                                                                                                                                                                                                                       |

- **FR-013**: News and Job MUST each be a tab of the career bar, so the pages the blocks led to stay
  reachable, and the HQ tab MUST stop lighting up on them. The bar already scrolls sideways on a
  phone. The Central keeps no "League news" or "Job" link in their place. _Owner decision,
  2026-11-26._
- **FR-014**: The Schedule MUST show the coach's calendar (upcoming and results) on its Regular
  Season tab, the Roster MUST show the team OVR and the top players, and the Job page MUST show the
  latest press conference. Their data comes from the career snapshot the pages can already read
  (`useCareer`) or from their own loaders; the plan chooses.
- **FR-015**: No information the Central showed MUST be missing from the app after the change. A test
  per row of the FR-012 table MUST assert the information on its destination screen.
- **FR-016**: The back link "← HQ" on News, Job, Market, Draft and Renewals stays. The News page's
  `from=central` address stays valid.
- **FR-017**: The skeleton (`HqSkeleton`) MUST match the new layout, and every touched component MUST
  follow `docs/STYLE_GUIDE.md` (camelCase files, no index files, components up to 200 lines, types
  in `types.ts`). A block no longer used by the Central and not reused elsewhere is deleted with its
  tests.

- **FR-018**: The development tools MUST show and work only for an admin account, and still never in
  production. In the UI a non-admin sees no development tool: not the Central's "Development Tools"
  box (Change Team, Reset Season), nor Start season on the empty Central or Schedule, nor Generate
  playoffs, and `/play/franchise?change=true` sends them to the Central. The Server Actions
  `leaveTeam`, `resetSeason`, `createSeason` and `generatePlayoffs` MUST answer `not_allowed` to a
  non-admin even when called directly. An admin is an account in the `admins` table, as the game's
  header and `/admin` already decide it. Choosing a first team on `/play/franchise` is not a
  development tool and stays open to everyone.

### Key Entities

- **Decision row**: one pending thing on the Central. It has a kind (press, draft, roster cut,
  trades, renewals, job), a short text built from the snapshot, a destination address and a feature
  name. It exists only while its state holds; it is derived from `HubSnapshot` and stored nowhere.
- **Career snapshot (`HubSnapshot`)**: unchanged. The strip reads only fields it already has.

## Measurement _(mandatory)_

- **Events**: no new event. The strip's rows reuse `feature_used` (browser), sent by `HqLink`. The
  press question keeps `press_question_viewed` (browser) and `press_answered` and
  `press_question_expired` (server). Events that lose their only sender with the blocks are removed
  from `eventCatalog.ts` and `eventProperties.ts`: `news_item_opened` (sent by the Central's news
  items). The values `central` of `NewsViewSource` and `JobViewSource` stay only if the plan finds a
  sender left; the News and Job tabs send `news_viewed` and `job_status_viewed` with the source the
  plan names (`menu` and `job_page` exist today).
- **Features** (`featureCatalog.ts`): new `central.roster_cut` (the Central's roster-over-limit row).
  The rows reuse `central.trade_proposals`, `central.renewals`, `central.draft` and `central.job`.
  Removed, as no link sends them any more: `central.news`, `central.market`, `central.roster_pulse`,
  `central.team_calendar`. `central.division_table`, `central.offseason_summary`, `central.bracket`,
  `central.no_games`, `central.simulate_rest` and `central.watch_games` stay. New for the tabs'
  own openings, only if the plan finds them unmeasured: the existing `news`, `job_security` and
  `market` features already count the pages' openings.
- **Dashboards** (`lib/analytics/dashboards/engagementDashboard.ts`, "Redzone · Engajamento"): the
  charts that cover the Central today are "Recursos usados" (`features_used`, by feature, which
  already counts every `central.*` link), "Resumos da semana vistos", "Até que semana as pessoas
  chegam" and "Como quem está fora termina os playoffs" (the week card), the press charts ("Respostas da coletiva por tom",
  "Coletivas respondidas e expiradas por dia", "Repetição do tom nas respostas"), "Visitas à página de notícias" and
  "Notícias da Central seguidas", and "Cargo visto por dia". Changes:
  - "Notícias da Central seguidas" loses its second series (`news_item_opened`) and its `central`
    source: the chart is removed, or repointed to the News tab's visits, as the plan decides.
  - "Cargo visto por dia" keeps working through the Job tab and the Job page; its `central`
    breakdown value stops appearing.
  - New chart "Cliques da Central por destino": `feature_used` filtered to the Central's features,
    as a bar by feature, so the owner sees which row the coaches follow and compares it with the
    weeks before the release. The plan checks the filter `chartQueries.ts` supports; if it has none,
    the chart lists the features.
  - `catalogCoverage.test.ts` must stay green: no event left on no chart without an `offDashboard`
    reason.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the analytics change.
- **Limit**: nothing here measures the scroll itself. The two answers the owner wants (does the
  coach find what moved, and does the coach use the strip) come from the News, Job, Market, Draft and
  Renewals page-opening counts staying level after the release, and from the strip's clicks. A scroll
  depth event can come later if that is not enough.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: At 1440×900, in a regular-season week with a press question, trade offers and the job warning pending, the week card,
  the strip and the division table are fully visible with no scroll (checked in the browser on the
  build).
- **SC-002**: At 390 px wide, the week card is the first block and the strip the second (checked in
  the browser and by the component test).
- **SC-003**: The Central renders at most 4 blocks in a regular-season week (week card, strip, team
  card, division table), against 10 in every week today (up to 17 with every conditional block); with every phase block it renders at most 8.
- **SC-004**: All 12 rows of the FR-012 table have a test that finds the information on the
  destination screen.
- **SC-005**: Every pending state in FR-005 has a row test, a "no row when cleared" test and a click
  test that asserts the `feature_used` sent.
- **SC-006**: The page-opening counts of Market, Draft, Renewals, News and Job on "Recursos usados"
  and the page-view charts do not fall after the release, over the first two weeks (read by the
  owner; a fall means the coach cannot find the page).
- **SC-007**: `yarn typecheck`, `yarn lint`, `yarn test:website` and the Quality Gates in the
  constitution pass, and the browser check of the Central at `localhost:3000/play/dashboard` is done
  at both sizes.

## Assumptions

- "The Central" is the page at `/play/dashboard`, the **HQ** tab of the bar. The copy keeps "HQ" as
  the tab's label; this spec does not rename it.
- The owner's request is a layout change. No simulation rule, server data or database table changes,
  and no migration is needed. The snapshot (`getHub`) keeps returning the same fields; the Central
  just reads fewer of them. A later round may drop the fields no screen reads any more.
- `RecentResults` is dropped without a replacement on the Central because the calendar's Results tab
  held the same list (see "What the code does today"), and the calendar moves to Schedule.
- The Job row is a warning added by this spec, not a block moved; the owner may drop it.
- The site's `hqPreview.webp` shows the old Central. Taking a new capture (`docs/DEMO_LEAGUE.md`)
  is outside this issue; the home keeps the old image until the owner retakes it.
- Texts of the strip are in English, as the rest of the game.
- The artboards decide the strip's look, the Central's column layout, where the phase blocks sit and
  how the press question shows. This spec fixes what is on the page and its order, not its drawing.
