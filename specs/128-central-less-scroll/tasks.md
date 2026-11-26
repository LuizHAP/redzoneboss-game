---
description: 'Task list for RED-128: Central with less scrolling, blocks on the right tabs'
---

# Tasks: Central With Less Scrolling, Blocks on the Right Tabs

**Input**: Design documents from `specs/128-central-less-scroll/`

**Prerequisites**: plan.md, spec.md (owner decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before its
code, except the tasks marked "passes at once": they cover information that already lives on its
destination, and the revert check in quickstart.md section 2 proves them by removing what they cover.

**Organization**: grouped by user story. Paths are from the repository root; `W/` stands for
`packages/website/` and `G/` for `packages/website/game/`. Tests run with
`yarn workspace @endzone/website run test <path>`. Add no comment that narrates a task or cites an FR or
task ID (the owner's rule); a comment is only for a non-obvious why. Never run the site's dev server.
Do not touch `W/public/hqPreview.webp`, `docs/`, `packages/league`, `packages/shared` or
`packages/database`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline and the design source, checked before code

- [x] T001 Run `yarn workspace @endzone/website run test game/components/hq game/components/career game/components/schedule game/components/roster game/screens lib/analytics` and `yarn typecheck` for a green baseline; `git status` shows only `specs/128-central-less-scroll/`
- [x] T002 [P] Read the boards on the canvas "Redzone Boss Admin" (page "Carreira", version 68: CentralProposal, CentralProposalPhone, CentralTodo, CentralGameCard, CentralTeamCard, CentralDivision, CentralCalendar, ScheduleReceiving) against `contracts/decisionsStrip.md` and `contracts/destinationScreens.md`; note any difference at the end of `specs/128-central-less-scroll/research.md` under a new heading R14. If a board no longer matches what the contracts say, stop and ask the owner
- [x] T003 [P] (not done by the build agent: needs the running site) Find the port the running site serves (`lsof -iTCP -sTCP:LISTEN`, `lsof -a -p <pid> -d cwd`); if it does not serve `.worktrees/red-128`, tell the owner before the browser tasks (never start a server). With it serving this worktree, take the "before" screenshots of the Central at 1440×900 and 390 px for the pull request Evidence: site on :3000 serves .worktrees/red-128; screenshots in /private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/qa128 (01, 06).

**Checkpoint**: baseline green, design source and server known

---

## Phase 2: Foundational

**Purpose**: the shared types, fixtures and the link that every story uses

**CRITICAL**: no story starts before this phase is done.

- [x] T004 [P] Create the types of the decision row (`DecisionRow`, `PressDecisionRow`, `LinkDecisionRow`, `DecisionTone`) as in `data-model.md` in `G/lib/career/decisionRows/types.ts`
- [x] T005 [P] Create the fixtures `makeDraftBlock`, `makeTradeProposals` and `makeRenewalsBlock` (each with overrides, valid against `DraftBlockData`, `TradeProposalsBlock`, `RenewalsBlock`) in `G/__tests__/mocks/pendingDecisions.ts`; the press and job fixtures already exist (`pressView.ts`, `jobStanding.ts`)
- [x] T006 [P] Add the test first to `G/components/hq/hqLink/hqLink.test.tsx`: a `className` given to `HqLink` is applied to the link, the default classes remain when none is given, and a click still sends `feature_used` with its `feature`; see it fail
- [x] T007 Add the optional `className` to `G/components/hq/hqLink/types.ts` and apply it with `cn` in `G/components/hq/hqLink/hqLink.tsx` (depends on T006)

**Checkpoint**: foundation ready

---

## Phase 3: User Story 1 - See this week at first sight (Priority: P1) MVP

**Goal**: the Central shows the week card, the decisions strip and the division table (plus the team card)
in the boards' layout, and nothing of the old stack (FR-001, FR-002, FR-003, FR-004, FR-017).

**Independent Test**: render the Central from a mid-season snapshot with a press question, trade offers and the job
warning pending and check which blocks exist and in which order; open it at 1440×900 and 390 px in
the browser and compare with the boards.

**Note on order**: `hqContent.tsx` (T014) renders the strip, so it waits for the strip's component
(T026, Phase 4). Everything else in this phase runs first or in parallel with Phase 4.

### Tests for User Story 1 (write first, see them fail)

- [x] T008 [P] [US1] Create `G/components/hq/hqPage/components/hqContent/hqContent.test.tsx`: from a mid-season `makeHubSnapshot` with a pending press question, two trade offers and a `pressure` job, the Central has the week card, the heading `Your decisions`, the team card and the division table, and none of the headings `Around the league`, `League news`, `Job security`, `Trade offers`, `Renewals`, `Draft`, `Market`, `Recent results`, `Roster pulse`, `Press conference` as a block, nor the `Upcoming`/`Results` tabs, nor any `tablist`; in the DOM the week card comes before the strip, the strip before the team card, the team card before the division table (`compareDocumentPosition`); the top-level blocks of a regular-season week number four (SC-003)
- [x] T009 [P] [US1] Update `G/components/hq/teamCard/teamCard.test.tsx`: the card shows `Team OVR`, the value and `56 players` from `roster`, in the third cell; with no division position it shows Record and Team OVR only
- [x] T010 [P] [US1] Create `G/components/hq/hqPage/components/hqSkeleton/hqSkeleton.test.tsx`: `hq-skeleton` has `aria-busy` and four placeholders, two per column of the new grid, in the order week card, strip, team card, division table
- [x] T011 [P] [US1] Update `G/screens/dashboardScreen/dashboardScreen.test.tsx` (the case "links the blocks to their screens" and any assertion about a removed block now assert the strip's links) and `G/components/hq/hqPage/components/hqContent/hqContentDemoLeague.test.tsx` (the demo league's Central, strip included, shows no real nickname or conference name); the week card, advance and recap cases stay as they are and must stay green (FR-004, passes at once)

### Implementation for User Story 1

- [x] T012 [US1] Add `roster: Pick<HubRoster, 'averageOverall' | 'count'>` to `G/components/hq/teamCard/types.ts` and the third cell (Team OVR in the primary colour, `<count> players` under it, two columns when `divisionPosition` is null) to `G/components/hq/teamCard/teamCard.tsx` (depends on T009)
- [x] T013 [P] [US1] Make the week card compact from `lg` with `lg:` classes only, no prop: padding 16 and gap 12 in `G/components/hq/weekGameCard/weekGameCard.tsx`, 44 px marks in `G/components/hq/weekGameCard/components/teamColumn/teamColumn.tsx` and `.../matchupRow/matchupRow.tsx`, the 48 px Play button and the two "In division" lines joined by a middle dot in `.../gameDayView/gameDayView.tsx`; below `lg` the card is unchanged and no state, label or event changes
- [x] T014 [US1] Rebuild `G/components/hq/hqPage/components/hqContent/hqContent.tsx`: centred `max-w-7xl`, grid `lg:grid-cols-[1.5fr_1fr]`, left column `WeekGameCard` (`order-1`) then `DecisionsStrip` (`order-2`), right column `TeamCard` (`order-3`) then `DivisionTable` (`order-4`), `display: contents` wrappers below `lg` as today (`HQ_COLUMN` stays exported); drop every moved block and its imports; pass `roster={snapshot.roster}` to `TeamCard` and the five source fields to the strip; keep the draft-first `onOpenGame` and `renewalsLeaving` wiring of the week card (depends on T008, T012, T013, T026)
- [x] T015 [US1] Rebuild `G/components/hq/hqPage/components/hqSkeleton/hqSkeleton.tsx` on the same grid with the four placeholders (depends on T010, T014)

**Checkpoint**: the Central is the board's layout and the old stack is not on it

---

## Phase 4: User Story 2 - Know what waits on me and go straight to it (Priority: P1)

**Goal**: the "Your decisions" strip lists only what is pending, one row each, in the fixed order, each linking to the tab that
handles it, the press question answerable in place, and one quiet line when nothing pends (FR-005 to
FR-008, FR-010, FR-011).

**Independent Test**: render the strip with each pending state alone and then all at once; each row appears only
for its state, links to the right address and sends its `feature_used`; the press question is answered
in place.

### Tests for User Story 2 (write first, see them fail)

- [x] T016 [P] [US2] Create `G/lib/career/decisionRows/buildDecisionRows.test.ts` with the fixtures of T005: each state alone gives exactly its row with the title, detail, `to`, `feature` and tone of `contracts/decisionsStrip.md` (press pending; draft on the clock, in progress and up next; roster over limit; one and two trade offers with and without `weeksLeft`; one and three renewals with and without `topLeaving`; job at `pressure` and `hot_seat`); each cleared state gives none (press answered or null, draft `complete` or null, `rosterOver` null, count 0, `leaving` 0, tradeProposals null, renewals null, job `secure` and `stable`); all at once gives the six rows in the order press, draft, roster cut, trades, renewals, job (a draft that is not complete and `rosterOver` never come together); nothing pending gives `[]`
- [x] T017 [P] [US2] Create `G/components/hq/decisionsStrip/components/decisionRow/decisionRow.test.tsx`: a link row shows its title, detail and CTA, links to its `to`, has a 44 px minimum height class, and a click sends `trackEvent('feature_used', { feature })` with the row's feature (mock `@/lib/analytics/trackEvent`)
- [x] T018 [P] [US2] Create `G/components/hq/decisionsStrip/components/pressDecisionRow/pressDecisionRow.test.tsx`: the row is a button with `aria-expanded`, opened it shows the kind, the question and four answers; answering calls `answerPress` with the question id and tone (mock the action), sends `press_conference`, shows the effect panel and calls `onAnswered`; a failed answer shows `The answer could not be sent. Try again.` and keeps the answers; `press_question_viewed` is sent once per question when the row first mounts, and not again on re-render
- [x] T019 [P] [US2] Create `G/components/hq/decisionsStrip/decisionsStrip.test.tsx`: per pending state the row appears with the right `href` (`/play/draft`, `/play/roster`, `/play/market?tab=trades`, `/play/renewals`, `/play/job`); a click on each sends its `central.*` feature; with all six the order is the contract's and the pill reads `6 waiting`; re-rendering with a state cleared (trades null, draft complete) removes the row and its link; nothing pending shows `Nothing waiting on you this week`, `All clear` and no list; answering the press question drops the pill by one and keeps the answered row
- [x] T020 [P] [US2] Update `G/components/hq/pressBlock/pressBlock.test.tsx` for the body without its own card: no `Press conference` heading or `Decision` pill, the kind, week, question, four tones, no effect before the answer, `answerPress` and `press_conference` as before, `onAnswered` called with the question id after a successful answer, the answered view's `PressAnsweredPanel` after it

### Implementation for User Story 2

- [x] T021 [US2] Add `'central.roster_cut'` to `W/lib/analytics/featureCatalog.ts` ("The Central's decisions strip row that links a roster over the limit to the roster") and reword the descriptions of `central.draft`, `central.renewals`, `central.trade_proposals` and `central.job` as in `contracts/analytics.md` (their keys stay)
- [x] T022 [US2] Implement `buildDecisionRows(source)` in `G/lib/career/decisionRows/buildDecisionRows.ts` (under 150 lines; uses `slotLabel`, `STATUS_LABELS`, `signed`, `marketAddress`, `gamePaths`) (depends on T004, T016, T021)
- [x] T023 [US2] Change `G/components/hq/pressBlock/pressBlock.tsx` and `types.ts`: drop the `HqBlock` card and its header pill, render the body (kind, question, answers or answered panel, error, note) and the week label, call `onAnswered?.(view.id)` after a successful answer; delete nothing else of the press folder (depends on T020)
- [x] T024 [P] [US2] Create `G/components/hq/decisionsStrip/components/decisionRow/decisionRow.tsx` and `types.ts` (a `<li>` with the tone dot, title, detail and an `HqLink` with the board's CTA style through `className`) (depends on T007, T017)
- [x] T025 [US2] Create `G/components/hq/decisionsStrip/components/pressDecisionRow/pressDecisionRow.tsx` and `types.ts`: the row with the `Answer here` button, the region with `PressBlock` and `PressViewTracker`, the answered wording (depends on T018, T023)
- [x] T026 [US2] Create `G/components/hq/decisionsStrip/decisionsStrip.tsx` and `types.ts`: the card, the header with `Your decisions` and the pill, the empty state, the list from `buildDecisionRows`, the local `answeredPressId` state (depends on T019, T022, T024, T025)

**Checkpoint**: the strip works on its own and, with T014, on the Central

---

## Phase 5: User Story 3 - The moved information is where the coach expects it, nothing lost (Priority: P2)

**Goal**: every removed block has its information on a screen of the career bar, the bar has News and Job tabs, and the
moved blocks are deleted (FR-012 to FR-017, SC-004).

**Independent Test**: for each row of the table in `contracts/destinationScreens.md`, render the destination screen with a
snapshot and assert the information is on it.

### Tests for User Story 3 (write first; those marked "passes at once" are proved by the revert check)

- [x] T027 [P] [US3] Update `G/components/career/careerBar/careerBar.test.tsx`: the tabs read HQ, Roster, Schedule, Standings, News, Job, Market (plus Renewals and Draft only with their data); on `/play/news` the News tab has `aria-current="page"` and HQ has not; the same for `/play/job`; `/play/dashboard` marks HQ only
- [x] T028 [P] [US3] Update `G/components/hq/teamCalendar/teamCalendar.test.tsx`: the card is a region named `Your season` with `Upcoming` (default) and `Results` tabs, the empty lines, and no `Full schedule` link
- [x] T029 [P] [US3] Update `G/components/schedule/scheduleView/scheduleView.test.tsx` and `G/screens/scheduleScreen/scheduleScreen.test.tsx`: with a `calendar` the Regular Season tab shows the `Your season` card with the five results and the upcoming games beside the games; with `calendar` null, a missing season or an upcoming season it shows none; the Playoffs tab does not show it; for a playoff week the `Other games` summary reads the live and final counts (passes at once)
- [x] T030 [P] [US3] Create `G/components/roster/rosterHighlights/rosterHighlights.test.tsx` and update `G/screens/rosterScreen/rosterScreen.test.tsx`: `Team OVR` with `averageOverall`, `Players` with `count`, the top players with position, number, abbreviated name and overall; the payroll block and the counts are still there; nothing renders without the hub
- [x] T031 [P] [US3] Create `G/screens/jobScreen/components/latestPress/latestPress.test.tsx` and update `G/screens/jobScreen/jobScreen.test.tsx`: an answered `press` shows the week, the kind, the question, the answer chosen and the three effects with their signs; a pending or null `press` shows no press block
- [x] T032 [P] [US3] Update `G/screens/marketScreen/marketScreen.test.tsx`: the Free agents tab shows `37 in the pool` next to the cap space for `poolCount` 37 and nothing for null; the Cap tab still shows cap space, payroll and floor (passes at once)
- [x] T033 [US3] Add the "passes at once" cases of the FR-012 rows that already live on their screen (after T031 and T032, which touch the same test files): `G/screens/newsScreen/newsScreen.test.tsx` (stories newest first, an importance 3 story present), `G/screens/marketScreen/marketScreen.test.tsx` (the Trades tab: offers with give, get, expiry and the deadline strip), `G/screens/renewalsScreen/renewalsScreen.test.tsx` (renewed of total, will leave, the best leaving player with his ask and years in the list), `G/screens/draftScreen/draftScreen.test.tsx` (a complete draft shows the rookies signed, the rookie payroll and the coach's best pick in `Your rookie class`), `G/screens/jobScreen/jobScreen.test.tsx` (three meters with deltas, the goal, wins against expected, the history with factors)
- [x] T034 [P] [US3] Add to `G/components/hq/hqPage/components/hqContent/hqContent.test.tsx` the assertion that each FR-012 row's block is absent from the Central, by heading, for a snapshot with every conditional field set (offers, renewals, draft, press, news, results)

### Implementation for User Story 3

- [x] T035 [US3] Add the News and Job tabs between Standings and Market in `G/components/career/careerBar/components/careerTabs/careerTabs.tsx` and delete `alsoActiveOn` and its use in `isActiveTab` (depends on T027)
- [x] T036 [P] [US3] Edit `G/components/hq/teamCalendar/teamCalendar.tsx`: remove the footer with `Full schedule`, the `HqLink` import and the `gamePaths` import if unused, name the card `Your season` (`aria-label` on the `Card`) (depends on T028)
- [x] T037 [US3] Add `calendar` to `G/components/schedule/scheduleView/types.ts` and `G/screens/scheduleScreen/types.ts`; in `scheduleView.tsx` lay the games and the `TeamCalendar` in a grid `lg:grid-cols-[2.2fr_1fr]` under the week selector (one column below `lg`, the calendar last); pass `calendar` and `teamId` from `scheduleScreen.tsx`; in `W/app/play/schedule/page.tsx` pass `calendar={hub === null ? null : { upcoming: hub.upcoming, results: hub.results }}` (depends on T029, T036)
- [x] T038 [P] [US3] Create `G/components/roster/rosterHighlights/rosterHighlights.tsx` and `types.ts` (an `HqBlock` titled `Team OVR and top players`, markup of the old `RosterPulse` without its link and payroll bar) and add it beside the Payroll block in `G/screens/rosterScreen/rosterScreen.tsx` in a two-column grid from `lg`, from the existing `payroll` prop (depends on T030)
- [x] T039 [P] [US3] Create `G/screens/jobScreen/components/latestPress/latestPress.tsx` and `types.ts` (an `HqBlock` titled `Press conference` with the `Answered` pill, the week, the kind label, the question and `PressAnsweredPanel`); add `press` to `G/screens/jobScreen/types.ts`, render the block in `jobScreen.tsx` between the goal and trust row and the history table only when `press?.answered != null`, and pass `press={hub?.press ?? null}` from `W/app/play/job/page.tsx` (depends on T031)
- [x] T040 [P] [US3] Add `poolCount` to `G/screens/marketScreen/types.ts` and `.../components/freeAgentsTab/types.ts`; show `N in the pool` next to `Your cap space:` in `freeAgentsTab.tsx`; pass it from `marketScreen.tsx`; in `W/app/play/market/page.tsx` pass `poolCount={hub?.market.freeAgentCount ?? null}` (depends on T032)
- [x] T041 [US3] Delete the moved blocks and their tests: the folders `G/components/hq/newsBlock`, `jobBlock`, `tradeProposalsBlock`, `renewalsBlock`, `marketBlock`, `draftBlock`; from `aroundTheLeague`, `recentResults` and `rosterPulse` only the main `.tsx`, its test and its `types.ts` (their `components/` stay: `LeagueGameRow`, `OutcomeChip`, `ResultRow`, `PayrollBar` are imported elsewhere); and `G/components/hq/hqPage/components/hqContent/hqContentMarket.test.tsx`. Then `grep -rn` each deleted name over `W/` to show no import is left, and run `yarn typecheck` (depends on T014, T034, T037, T038, T039, T040)

**Checkpoint**: every FR-012 row has its test; the bar has the two tabs; the old blocks are gone

---

## Phase 6: User Story 4 - Season phases still show up on the Central while they apply (Priority: P2)

**Goal**: the offseason summary, the honors, the playoff picture and the bracket sit under the grid while they exist
and leave when the phase passes (FR-001, FR-003, SC-003).

**Independent Test**: render a snapshot per phase and check the block is there; render a regular-season snapshot and check none is.

### Tests for User Story 4 (write first, see them fail)

- [x] T042 [P] [US4] Create `G/components/hq/hqPage/components/hqContent/hqContentPhases.test.tsx`: `offseason` set gives `OffseasonSummary`; `seasonResult` gives `SeasonHonors`; `playoffs` gives `PlayoffPicture`; a bracket prop gives `SeasonBracket`; a regular-season snapshot gives none; with all four the Central has eight blocks (SC-003) and the phase blocks come after the division table in the DOM (FR-003); the strip and the week card are not moved by their presence

### Implementation for User Story 4

- [x] T043 [US4] Add the phase band to `G/components/hq/hqPage/components/hqContent/hqContent.tsx`: after the grid, a `lg:grid-cols-2` band with `OffseasonSummary`, `SeasonHonors` and `PlayoffPicture` when their data exists, then `SeasonBracket` full width; keep the file under 200 lines (depends on T014, T042)

**Checkpoint**: all four stories work

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: measurement, proof the tests can fail, the full suites and the browser check

### Measurement (constitution VI, `contracts/analytics.md`)

- [x] T044 [P] Update `W/lib/analytics/dashboards/engagementDashboard.test.ts` first: `news_central_follow` is no longer a chart; the new `central_clicks_by_destination` has five `feature_used` series filtered `exact` on `feature` for `central.trade_proposals`, `central.renewals`, `central.draft`, `central.roster_cut`, `central.job`, with `ActionsBarValue`; see them fail
- [x] T045 Edit `W/lib/analytics/dashboards/engagementDashboard.ts`: remove the `news_central_follow` chart and add `central_clicks_by_destination` ("Cliques da Central por destino") as in the contract (depends on T044)
- [x] T046 Edit the catalogs once their senders are gone (after T041): remove `central.news`, `central.market`, `central.roster_pulse`, `central.team_calendar` from `W/lib/analytics/featureCatalog.ts`; remove `news_item_opened` from `W/lib/analytics/eventCatalog.ts` and `eventProperties.ts` (and the imports that become unused); set `JobViewSource` to `'job_page'`; reword the `news_viewed`, `job_status_viewed` and `press_question_viewed` descriptions; run `yarn workspace @endzone/website run test lib/analytics` so `catalogCoverage.test.ts` and `noRawCapture.test.ts` stay green (depends on T041, T045)

### Proof and gates

- [x] T047 Run the revert check of `quickstart.md` section 2 row by row (break the behaviour, see the named test fail, restore, see it pass); the rows marked "passes at once" are proved the same way; record the failing names for the pull request
- [x] T048 [P] Check the style guide on every created or changed file: `wc -l` shows each component under 200 lines and each lib file under 150; no `index` file; no barrel; types in `types.ts`; no comment narrating the change; every diff hunk maps to an FR in `git diff --stat` (the scope map)
- [x] T049 Run `yarn workspace @endzone/website run test`, `yarn test`, `yarn typecheck`, `yarn lint` and `yarn prettier --check .`; fix only what the change touched
- [x] T050 Run `npx prettier --write` on the files this change wrote, then T049's `yarn prettier --check .` again

### Browser check (quickstart section 3, Orca browser, no server started)

- [x] T051 (browser task, left for another agent) In the Orca browser at 1440×900 open `http://localhost:3000/play/dashboard` in a regular-season week with the press question, trade offers and the job warning pending and compare with the board "Central · proposta": the week card, the strip and the division table are inside the first screen with no scroll (SC-001); record where the strip's last row ends; if it is below the fold, fix spacing and not rows (research R11) Evidence: 2 rows (press, trades), strip ends at y=734 of 900; /private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/qa128/01-central-1440.png.
- [x] T052 (browser task, left for another agent) In the Orca browser at 390 px, light theme, compare with the board "Central · proposta, celular, tema claro": week card first, strip second, team card, division table (SC-002); rows wrap, targets are at least 44 px Evidence: order card, strip, team, division at 390 light; link 44 px; /private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/qa128/06-central-390-light.png.
- [ ] T053 (browser task, left for another agent) Walk steps 3 to 11 of `quickstart.md` section 3: each strip link lands on its tab; the press row opens, answers, and shows on Job afterwards; the empty strip; News and Job tabs; Schedule's "Your season" against "Schedule · recebendo o calendário do time"; Roster, Job and Free agents additions; the phase blocks; the demo league; then `yarn db:reset`; record pass, fail or "not reached" with a screenshot per step
- [ ] T054 (hand-off note, left for the final step) Confirm `W/public/hqPreview.webp` is unchanged in `git status` and write, in the hand-off note for the pull request, that it shows the old Central and the owner retakes it (spec Assumptions), that `/finish-issue RED-128` runs `/sync-dashboards`, and the three screens built without a board (Roster block, Job press block, Free agents total)

### Owner request: development tools for admins only (FR-018)

- [x] T055 Tests first, each seen failing: `leaveTeam.test.ts`, `developmentSeasonTools.test.ts` and `generatePlayoffs.test.ts` refuse a non-admin with `not_allowed` and the admin still passes (the `makeAdminForTest` helper); `page.test.tsx` of the franchise page redirects a non-admin from `?change=true`; `dashboardScreenStates.test.tsx`, `scheduleView.test.tsx` and `playoffBracket.test.tsx` show no development tool to a non-admin; production still refuses an admin
- [x] T056 `developmentToolsEnabled(isAdmin)` in `W/game/lib/developmentTools.ts`; `DevelopmentToolsProvider` and `useDevelopmentToolsEnabled` in `W/game/lib/developmentToolsProvider.tsx`, mounted in `gameShell.tsx` from its `isAdmin`; used by `hqDevTools`, `hqNoSeason`, `scheduleEmpty` and `playoffBracket`; the four actions pass `player.admin`; the franchise page passes `player.admin`
  - Revert record (source broken, test seen failing, restored): `leaveTeam.ts` -> "is refused for a player who is not an admin, keeping the career" (expected { ok: true, data: null } to match object { ok: false, error: 'not_allowed' }); `resetSeason.ts` and `createSeason.ts` -> "are refused for a player who is not an admin, and change nothing" (expected { ok: true, ... } to match object { ok: false, error: 'not_allowed' }); `generatePlayoffs.ts` -> "is refused for a player who is not an admin, and schedules nothing"; franchise `page.tsx` -> "never lets a player who is not an admin change team" (promise resolved instead of rejecting); provider reading the context -> "shows none of them to a player who is not an admin", "shows no Start season to a player who is not an admin", "is not offered to a player who is not an admin", "offers no way to start one to a player who is not an admin" (expected document not to contain element, found button)

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (1)** then **Foundational (2)** block everything.
- **US2 (4)** needs Foundational only. **US1 (3)** needs Foundational, and its T014 needs the strip (T026). In practice: do T008 to T013 and T016 to T026, then T014 and T015.
- **US3 (5)** needs Foundational; its T041 (deleting the blocks) needs the Central rebuilt (T014) and every destination done (T037 to T040), so no information is ever absent from the app.
- **US4 (6)** needs T014.
- **Measurement and Polish (7)**: T046 needs T041; the browser tasks need every story built.

### Within each story

- Tests first and seen failing; models and pure functions before components; components before screens
  and pages; deletions last.

### Parallel opportunities

- T002 and T003; T004 to T006; T008 to T011; T013 beside T012; T016 to T020; T024 beside T022; T027 to T034;
  T036, T038, T039 and T040 after their tests; T044 beside T042; T048 beside T047.

### Task count

Setup 3 (T001 to T003), Foundational 4 (T004 to T007), US1 8 (T008 to T015), US2 11 (T016 to T026),
US3 15 (T027 to T041), US4 2 (T042 to T043), Polish 11 (T044 to T054), owner request 2 (T055, T056). Total 56.

## Implementation strategy

1. Setup and Foundational.
2. Strip (US2) and the Central layout (US1) together: they are the issue's goal (MVP). Stop and look
   at them in the browser at 1440×900 against the board before going on.
3. Destinations (US3) and the deletion of the old blocks, then the phase band (US4).
4. Measurement, revert check, gates and the browser walk-through (Polish).

## Revert check record (T047)

Each behaviour was broken in the source, the named test seen failing, the source restored and the suite seen passing (working tree byte-identical afterwards). First failing case per row:

- builds the roster cut row for a roster over the limit; builds no row for a state that is not pending (draft complete, press answered, job stable, trades 0, renewals 0); keeps the order press, draft, roster cut, trades, renewals, job (`buildDecisionRows.test.ts`)
- shows the title, the detail and a link to its tab; counts the click with the feature of its row (`decisionRow.test.tsx`)
- keeps its default classes and applies the one it is given (`hqLink.test.tsx`)
- says so in one quiet line; keeps the answered press row but stops counting it (`decisionsStrip.test.tsx`)
- opens the question and the four answers in place; counts the question as shown once (`pressDecisionRow.test.tsx`)
- sends the tone chosen, locks the buttons meanwhile and shows the effect (`pressBlock.test.tsx`, covers `onAnswered` and `press_conference`)
- has four top-level blocks and no tabs; shows the offseason summary (`hqContent.test.tsx`, `hqContentPhases.test.tsx`)
- shows the team, its division, stadium, record, position and team rating (`teamCard.test.tsx`)
- is busy and holds four placeholders, two per column (`hqSkeleton.test.tsx`)
- says the season has not started when there is none, and keeps the tabs (`careerBar.test.tsx`, News and Job removed)
- is a region named Your season with Upcoming first and Results, and no link out (`teamCalendar.test.tsx`)
- shows the Your season card with the results and the upcoming games; reads the live and final counts; hands the calendar to the regular season view (`scheduleView.test.tsx`, `scheduleScreen.test.tsx`)
- shows the team rating, the player count and the top players by overall; shows the team rating and the top players beside the payroll (`rosterHighlights.test.tsx`, `rosterScreen.test.tsx`)
- records the latest answered press conference between the goal and the history; shows the week, the kind, the question, the answer chosen and its three effects (`jobScreen.test.tsx`, `latestPress.test.tsx`)
- shows how many players are in the pool next to the cap space (`marketScreen.test.tsx`)
- lists each offer with what the coach gives and gets and when it expires (`tradesTab.test.tsx`); shows how many were renewed, how many will leave (`renewalsScreen.test.tsx`); puts the coach best pick in the rookie class (`draftScreen.test.tsx`); shows the type, the chip of the own team and the importance of each card (`newsScreen.test.tsx`)
- shows every event on a dashboard chart, or says why it stays off (`catalogCoverage.test.ts`, with `news_item_opened` back); counts the clicks of each strip destination as a bar per feature (`engagementDashboard.test.ts`)

Not reverted one by one: the DOM order week card, strip, team card, division table (`hqContent.test.tsx`) and the week card guard cases, which stayed green throughout.

### Review fixes, revert record

Each broken in the source, seen failing, restored, seen passing:

- Job page hands `JobScreen` the hub's press (`app/play/job/page.test.tsx`, "hands the job screen the Central's latest press question, or none without a Central"; the case walks the element tree, because `CareerHub` also carries the hub and made a plain string match pass)
- Schedule page hands `ScheduleScreen` the calendar, or null without a hub (`app/play/schedule/page.test.tsx`)
- Compact week card: no empty bordered wrapper with neither division line; no rule above the division alone (`gameDayView.test.tsx`)
- `PayrollBar`: over the cap, at the floor (`payrollBar.test.tsx`). The `salaryFloor > 0` guard is redundant with `payroll < salaryFloor`, so no test can fail without it; its case stays as a documented edge.
- Press row stays mounted when hidden: with a conditional render, "keeps the effect panel and no answer buttons when the row is hidden and shown again" fails (`decisionsStrip.test.tsx`)
- `JobMeter` without its "last game" label (`jobMeter.test.tsx`); `LatestPress` renders nothing for a pending question (`latestPress.test.tsx`); `RosterHighlights` not rendered from `hubRoster` (`rosterScreen.test.tsx`)
- Answered press row survives the refresh: with the strip rebuilding its rows from the refreshed snapshot only, "keeps the answered press row, its effect panel and the count when the press leaves the rows" fails (`decisionsStrip.test.tsx`: unable to find "Press conference answered")
