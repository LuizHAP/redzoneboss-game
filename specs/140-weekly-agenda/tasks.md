---
description: 'Task list for RED-140, the week agenda on the Central'
---

# Tasks: This Week's Agenda on the Central

**Input**: Design documents from `/specs/140-weekly-agenda/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (`agendaRead.md`,
`agendaCard.md`, `events.md`), quickstart.md

**Tests**: Required (constitution II, spec FR-020). In every story the tests are written first and
seen failing before the implementation. Each one is then shown to fail with its change reverted
(Polish, T069). While building, run only the touched test files (quickstart "Automated checks").
The full suites run once, in Polish.

**Organization**: by user story, in the spec's priority order. All paths are relative to the
worktree root `/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-140`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story (US1 to US6)

---

## Phase 1: Setup

**Purpose**: a worktree that runs the tests and a known dev server

- [x] T001 Install the worktree's dependencies with `yarn install` at the worktree root when `node_modules` is missing, check that `.env` and `.env.development.local` are there, and find the dev server serving this worktree with `lsof -iTCP -sTCP:LISTEN -n -P` (never start one; CLAUDE.md)
- [x] T002 [P] Read the design boards before building the card: "Central · pauta da semana (RED-140)", "…, celular", "Central · pauta vazia (RED-140)" desktop and phone, "Central · primeira partida (RED-140)" on the canvas, and the `CentralAgenda` and `CentralAgendaScreen` components (rows 46 px desktop and 52 px phone, pill colors, CTA labels, agenda above the week card); local copies in `/private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/canvas140/project/`

---

## Phase 2: Foundational

**Purpose**: the types and fixtures every story uses

**⚠️ CRITICAL**: no story starts before this phase is done

- [x] T003 [P] Add `export type AgendaItemType = 'first_game' | 'game' | 'press' | 'trades' | 'renewals' | 'draft' | 'roster_cut' | 'job'` beside `MarketTab` in `packages/website/lib/analytics/eventProperties.ts` (type only; the events come in US6)
- [x] T004 Create `packages/website/game/server/data/hub/agenda/types.ts` with `AgendaTone`, `AgendaLinkItem`, `AgendaPressItem`, `AgendaItem`, `Agenda`, `AgendaSource` and `AgendaRule` as in `data-model.md`, importing `AgendaItemType` from T003, `FeatureName` and `PressView`
- [x] T005 [P] Create `packages/website/game/server/data/hub/types.ts` with `export type HubRead = HubSnapshot & { agenda: Agenda }`
- [x] T006 [P] Create the test fixtures `packages/website/game/__tests__/mocks/agenda.ts`: `makeAgenda(items, pendingCount?)`, `makeLinkItem(overrides)` and `makePressItem(press?)` built on `makePressView`

**Checkpoint**: the types compile and the fixtures import them

---

## Phase 3: User Story 1 - The coach sees what needs a decision now (Priority: P1) 🎯 MVP

**Goal**: one "This week" card at the top of the Central, built on the server, in the fixed order,
at most five items, each linking to its screen; the strip is gone.

**Independent Test**: a server test builds the agenda from a snapshot with every module pending and
checks the items, the order and the cap; a screen test renders the Central with that agenda and
checks the card sits above the week card.

### Tests for User Story 1 (write first, see them fail)

- [x] T007 [P] [US1] Write `packages/website/game/server/data/hub/agenda/weekGameItem.test.ts` for the `game` type: game day gives "Week 7 game", reason "Saints, 1:00 PM" (and "Saints at Lambeau Field, 1:00 PM" with a stadium), CTA "Play", `to` `/play/game/<id>`, tone urgent, `feature` null; in progress gives "In progress · Q3 8:12" and "Resume"; playoff games give "Wild Card game", "Divisional game", "Conference Championship", "Super Bowl"; `weekDone`, `noGames`, `seasonComplete`, a bye and an open draft give nothing; a complete draft gives the item (FR-005, research R4)
- [x] T008 [P] [US1] Write `packages/website/game/server/data/hub/agenda/decisionItems.test.ts`, ported from `packages/website/game/lib/career/decisionRows/buildDecisionRows.test.ts`: the press, trades, renewals and job items with the same titles, reasons, links and `feature` as on `main`, tones mapped `bad`→`urgent` and `mid`→`normal`, press CTA "Answer", each absent when its module is not active (FR-002, FR-005)
- [x] T009 [P] [US1] Write `packages/website/game/server/data/hub/agenda/draftItems.test.ts`, ported from the same test: the draft item on the clock (urgent, "Pick 1.05" or "Week 1 waits for the draft"), up next and in progress (normal), none when complete; the roster cut item "Roster at 56 · Cut down to 53 before week 1" (FR-002, FR-005)
- [x] T010 [P] [US1] Write `packages/website/game/server/data/hub/agenda/buildAgenda.test.ts`: with every module pending, the types are game, press, trades, renewals, draft and the first five show with `pendingCount` 7 (US1 AS4); each type alone gives only itself; the same input twice gives equal agendas; nothing pending gives no item and `pendingCount` 0; an open draft lists the draft and no game item (FR-003, FR-004, SC-001). Built with six pending, not seven: the open draft hides the game item, so the real rules reach at most six at once; the cut and the count are shown with six (game or draft) and with an extra rule (T053)
- [x] T011 [P] [US1] Write `packages/website/game/server/data/hub/getHubAgenda.test.ts` on PGlite (`openServerTestDatabase`, `teamPlayerForTest`): a new career's Central read carries an agenda whose first item links to `/play/game/<week 1 game of the team>` and whose second item is the press conference (US1 AS1); `getHub.test.ts` still passes unchanged
- [x] T012 [P] [US1] Write `packages/website/game/components/hq/agendaCard/agendaCard.test.tsx`: heading "This week", one row per item in the given order with title, reason and CTA, pill "3 pending", red dot for urgent and amber for normal, phone row classes (`min-h-[52px]`, two `truncate` lines) and desktop classes (`sm:min-h-[46px]`, one `truncate` line) (FR-008, FR-009, FR-015)
- [x] T013 [P] [US1] Write `packages/website/game/components/hq/agendaCard/components/agendaLinkRow/agendaLinkRow.test.tsx`: the link's `href` and label, `min-h-11`, `feature_used` sent with the item's feature on click, none when `feature` is null (FR-009, FR-018)
- [x] T014 [P] [US1] Write `packages/website/game/components/hq/agendaCard/components/agendaPressRow/agendaPressRow.test.tsx`, ported from `pressDecisionRow.test.tsx`: "Answer" toggles `PressBlock` in place (`aria-expanded`), `press_question_viewed` is sent once, an answer calls `answerPress` (FR-002, FR-009)
- [x] T015 [P] [US1] Update `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.test.tsx`: blocks in the order agenda, week card, team card, division table; still four top-level blocks; no "Your decisions" (FR-001)
- [x] T016 [P] [US1] Update `packages/website/game/components/hq/hqPage/components/hqContent/hqContentDemoLeague.test.tsx` and `hqContentPhases.test.tsx` to pass an agenda; in the demo test build it with `buildAgenda` from the city-only snapshot and assert no real nickname in the agenda
- [x] T017 [P] [US1] Update `packages/website/game/components/hq/hqPage/components/hqSkeleton/hqSkeleton.test.tsx`: the agenda placeholder comes first, then the week card's (FR-016)
- [x] T018 [P] [US1] Write `packages/website/game/screens/dashboardScreen/dashboardScreenAgenda.test.tsx` and move the strip's "links the strip's rows to their screens" test out of `dashboardScreen.test.tsx`: rendered through `CareerProvider`, `CareerHub` and `DashboardScreen` with an agenda, the agenda region precedes the week card in the document and its rows link to `/play/market?tab=trades`, `/play/renewals`, `/play/draft`, `/play/roster`, `/play/job` and `/play/game/<id>` (US1 AS1, AS3); pass the new `agenda` prop in `dashboardScreen.test.tsx` and `dashboardScreenStates.test.tsx`

### Implementation for User Story 1

- [x] T019 [P] [US1] Create `packages/website/game/server/data/hub/agenda/weekGamePlayable.ts` (`gameDay` or `inProgress`, a game, draft null or complete)
- [x] T020 [US1] Create `packages/website/game/server/data/hub/agenda/weekGameItem.ts` for the `game` type: titles, reasons with `matchupSides`, `liveLabel` and the kickoff time, CTA Play or Resume, `gamePaths.game(id)` (depends on T019)
- [x] T021 [P] [US1] Create `packages/website/game/server/data/hub/agenda/decisionItems.ts` with `pressItem`, `tradesItem`, `renewalsItem` and `jobItem`, moving the text from `packages/website/game/lib/career/decisionRows/buildDecisionRows.ts` unchanged
- [x] T022 [P] [US1] Create `packages/website/game/server/data/hub/agenda/draftItems.ts` with `draftItem` and `rosterCutItem`, moving the text unchanged
- [x] T023 [US1] Create `packages/website/game/server/data/hub/agenda/agendaRules.ts` (`AGENDA_RULES` in the order of FR-004) and `packages/website/game/server/data/hub/agenda/buildAgenda.ts` (`AGENDA_LIMIT = 5`, walk, count, cut) (depends on T020 to T022)
- [x] T024 [US1] Create `packages/website/game/server/data/hub/agenda/readAgenda.ts` (`server-only`, `firstGamePending: false` until US2) and change `packages/website/game/server/data/hub/getHub.ts` to return `HubRead` with `agenda` (FR-003)
- [x] T025 [P] [US1] Create `packages/website/game/components/hq/agendaCard/agendaCard.constants.ts` (tone dots, row classes from the board) and `packages/website/game/components/hq/agendaCard/types.ts`
- [x] T026 [US1] Create `packages/website/game/components/hq/agendaCard/components/agendaLinkRow/agendaLinkRow.tsx` and `types.ts`: `next/link`, the two layouts, `feature_used` when `feature` is set
- [x] T027 [US1] Create `packages/website/game/components/hq/agendaCard/components/agendaPressRow/agendaPressRow.tsx` and `types.ts` from `PressDecisionRow`, with the CTA "Answer"
- [x] T028 [US1] Create `packages/website/game/components/hq/agendaCard/agendaCard.tsx`: region, heading, pill, list choosing the row by `kind` only (depends on T025 to T027)
- [x] T029 [US1] Change `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.tsx` and `types.ts`: an `agenda` prop, `AgendaCard` at `order-1` of the left column, `WeekGameCard` at `order-2`, `DecisionsStrip` removed
- [x] T030 [P] [US1] Change `packages/website/game/components/hq/hqPage/components/hqSkeleton/hqSkeleton.tsx`: `order-1 h-64` then `order-2 h-72` in the left column
- [x] T031 [US1] Pass the agenda down: `packages/website/app/play/dashboard/page.tsx` gives `hub?.agenda ?? null` to `DashboardScreen`; `packages/website/game/screens/dashboardScreen/dashboardScreen.tsx` and `types.ts`, `packages/website/game/components/hq/hqPage/hqPage.tsx` and `types.ts` take `agenda: Agenda | null` and hand it to `HqContent`
- [x] T032 [US1] Delete `packages/website/game/components/hq/decisionsStrip/` and `packages/website/game/lib/career/decisionRows/` with their tests, and confirm no reference is left with `grep -rn -e buildDecisionRows -e DecisionsStrip packages/website`
- [x] T033 [US1] Run the US1 test files (quickstart "Automated checks") until green

**Checkpoint**: the Central shows the agenda at the top with the game, press, trades, renewals, draft, roster and job rows in the new order, and no strip. Mid-build preview for the owner: screenshots at 360 × 640 and 1280 × 720 beside the boards.

---

## Phase 4: User Story 2 - A new account is told to play its first game (Priority: P1)

**Goal**: an account that never finished a game sees "Play your first game" first, in the game's
place.

**Independent Test**: a server test with an account that has no finished game, then one with a
finished game, checks item 0 shows only in the first case.

### Tests for User Story 2 (write first, see them fail)

- [x] T034 [P] [US2] Write `packages/league/src/services/career/hasFinishedCareerGame.test.ts` on `createTestDatabase`: false for a new career; true once a game of the career's team is `completed`; false when only another team's game of the same season is completed; false for another account's completed game and for the league's base season; true for a completed game in an ended career; true for the old team's game after a move recorded in `career_season_goals` (FR-007, research R5)
- [x] T035 [P] [US2] Add to `packages/website/game/server/data/hub/agenda/weekGameItem.test.ts`: with `firstGamePending` the item is `first_game`, "Play your first game", with the game's reason, CTA and link; Resume while in progress; never a `game` item at the same time (FR-006)
- [x] T036 [P] [US2] Add to `packages/website/game/server/data/hub/agenda/buildAgenda.test.ts`: a first-game source lists `first_game` then `press`, and no `game` (US2 AS1)
- [x] T037 [P] [US2] Write `packages/website/game/server/data/hub/agenda/readAgenda.test.ts` on PGlite: a new career gives `first_game`; a career whose week 1 game is `in_progress` gives `first_game` with Resume (US2 AS2); an account with a completed game in an ended earlier career gives `game` (US2 AS3); with a mocked `hasFinishedCareerGame`, it is not called when the draft is open or `results` is not empty (research R5)
- [x] T038 [US2] Add to `packages/website/game/server/data/hub/getHubAgenda.test.ts`: a new career's Central read lists `first_game` then `press` (US2 AS1, SC-004)

### Implementation for User Story 2

- [x] T039 [P] [US2] Create `packages/league/src/services/career/hasFinishedCareerGame.ts`: one `select exists (...)` as in research R5
- [x] T040 [US2] Add the `first_game` branch to `packages/website/game/server/data/hub/agenda/weekGameItem.ts`
- [x] T041 [US2] Set `firstGamePending` in `packages/website/game/server/data/hub/agenda/readAgenda.ts`: `weekGamePlayable(snapshot) && snapshot.results.length === 0 && !(await hasFinishedCareerGame(db, userId))` (depends on T039, T040)

**Checkpoint**: a reset career shows "Play your first game" and the press conference; after one finished game, never again.

---

## Phase 5: User Story 3 - A resolved item leaves without a reload (Priority: P1)

**Goal**: the press answered on the Central stops counting at once; an item resolved elsewhere is
gone when the coach comes back by any route, the back button included.

**Independent Test**: a screen test answers the press conference and checks the counter drops at
once; a server test checks the agenda built after a resolution no longer lists the item; a hook test
checks a restored Central refreshes.

### Tests for User Story 3 (write first, see them fail)

- [x] T042 [P] [US3] Write `packages/website/game/components/hq/agendaCard/agendaCardPress.test.tsx`, ported from the strip's press tests: an answer drops the pill at once and shows "Press conference answered" and its effect; a new agenda without the press keeps the answered row and the count; Hide and Show keep the effect and no answer buttons (US3 AS1, FR-012)
- [x] T043 [P] [US3] Write `packages/website/game/hooks/useFreshCentral/useFreshCentral.test.tsx` with the mocked router: a new read id gives `restored: false` and no refresh; the same id mounted again after a macrotask gives `restored: true` and one `router.refresh()`; a newer id ends it; StrictMode's immediate re-run of a fresh id causes no refresh (FR-013, research R7)
- [x] T044 [P] [US3] Add to `packages/website/game/server/data/hub/getHubAgenda.test.ts`: after `answerPressQuestion` the read has no press item; after the coach's game is set `completed` the read has no game item (US3 AS1, AS4)
- [x] T045 [P] [US3] Add to `packages/website/game/screens/dashboardScreen/dashboardScreenStates.test.tsx`: a `readId` already shown renders the skeleton and calls `router.refresh()`; a fresh `readId` renders the Central (US3 AS3)

### Implementation for User Story 3

- [x] T046 [US3] Keep the answered press in `packages/website/game/components/hq/agendaCard/agendaCard.tsx`: local `answeredPress` state, the row kept in place after a new agenda without it, the pill counting the items minus the answered press
- [x] T047 [P] [US3] Create `packages/website/game/hooks/useFreshCentral/shownReads.ts` (`wasShown`, `markShown` after a macrotask) and `packages/website/game/hooks/useFreshCentral/useFreshCentral.ts`
- [x] T048 [US3] Add the read id: `crypto.randomUUID()` in `packages/website/app/play/dashboard/page.tsx` after the hub read; `readId` through `packages/website/game/screens/dashboardScreen/dashboardScreen.tsx`, `packages/website/game/components/hq/hqPage/hqPage.tsx` (calls `useFreshCentral`, renders `HqSkeleton` while restored) and `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.tsx` to `AgendaCard` (depends on T047)

**Checkpoint**: answer in place, answer a trade on the market and come back by the career bar and by the back button: the item is gone, with no full reload.

---

## Phase 6: User Story 4 - Nothing pending says so (Priority: P2)

**Goal**: with no item, the card stays in place and says "Nothing pending. Advance the week."

**Independent Test**: render the Central with an empty agenda.

### Tests for User Story 4 (write first, see them fail)

- [x] T049 [P] [US4] Add to `packages/website/game/components/hq/agendaCard/agendaCard.test.tsx`: an empty agenda shows the heading, "All clear" and "Nothing pending. Advance the week.", with no list and no link (US4 AS1, FR-014)
- [x] T050 [P] [US4] Add to `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.test.tsx`: with an empty agenda the card is still the first block, above the week card

### Implementation for User Story 4

- [x] T051 [US4] Add the empty state to `packages/website/game/components/hq/agendaCard/agendaCard.tsx`: green check and the one line, per the "Central · pauta vazia" board

**Checkpoint**: after the week's game, with nothing else pending, the card shows the empty line in its place.

---

## Phase 7: User Story 5 - A new item type plugs in without changing the card (Priority: P2)

**Goal**: one new rule on the server shows a new type with no change to the card.

**Independent Test**: a card test renders an item type the card has never seen.

### Tests for User Story 5 (write first, see them fail)

- [x] T052 [P] [US5] Add to `packages/website/game/components/hq/agendaCard/agendaCard.test.tsx`: a link item whose `type` is a value outside `AgendaItemType` (cast) shows its title, reason and link like any other (US5 AS1, SC-005)
- [x] T053 [P] [US5] Add to `packages/website/game/server/data/hub/agenda/buildAgenda.test.ts`: `buildAgenda(source, [...AGENDA_RULES, extraRule])` lists the extra item last and counts it, with the card's code untouched

### Implementation for User Story 5

- [x] T054 [US5] Give `buildAgenda` in `packages/website/game/server/data/hub/agenda/buildAgenda.ts` the `rules` parameter defaulting to `AGENDA_RULES`, and check that `agendaCard.tsx` and both rows read `kind`, never `type`, to render

**Checkpoint**: the unknown-type test passes with no card change; replacing the `kind` branch with a switch on `type` makes it fail (revert check in T069).

---

## Phase 8: User Story 6 - The owner sees whether the agenda is used (Priority: P2)

**Goal**: `agenda_shown` and `agenda_item_opened` in the catalog, sent from the card, and four charts
on "Redzone · Engajamento".

**Independent Test**: catalog, chart, hook and row tests with the mocked `trackEvent`.

### Tests for User Story 6 (write first, see them fail)

- [x] T055 [P] [US6] Write `packages/website/game/components/hq/agendaCard/hooks/useAgendaShown.test.tsx`: mounting sends one `agenda_shown` equal to `{ item_count, pending_count, top_item, first_game, week }`; a render of the same week with other items sends nothing; a new week sends one more; a restored read id sends nothing; unmounting and mounting again (a new visit) sends one (US6 AS1, FR-017)
- [x] T056 [P] [US6] Add to `packages/website/game/components/hq/agendaCard/components/agendaLinkRow/agendaLinkRow.test.tsx`: a click sends `agenda_item_opened` equal to `{ item, position, item_count }`, then `feature_used` for a trade row; a game row sends only `agenda_item_opened` (US6 AS2, FR-018)
- [x] T057 [P] [US6] Add to `packages/website/game/components/hq/agendaCard/components/agendaPressRow/agendaPressRow.test.tsx`: opening the unanswered press sends one `agenda_item_opened` with `item: 'press'`; Show after the answer sends none
- [x] T058 [P] [US6] Write `packages/website/lib/analytics/dashboards/agendaCharts.test.ts`: the four charts' keys, series, `first_game: true` and `item: 'first_game'` step filters, breakdowns `item` and `pending_count`, the 7-day window and the 90-day range; `ENGAGEMENT_DASHBOARD.charts` has them right after `central_clicks_by_destination` (Measurement)

### Implementation for User Story 6

- [x] T059 [US6] Add `agenda_shown` and `agenda_item_opened` to `BrowserEventProperties` in `packages/website/lib/analytics/eventProperties.ts` and their browser entries to `packages/website/lib/analytics/eventCatalog.ts` (FR-019, `contracts/events.md`)
- [x] T060 [US6] Create `packages/website/game/components/hq/agendaCard/hooks/useAgendaShown.ts` (effect on the week, latest agenda through a ref, skip when `wasShown(readId)`) and call it from `packages/website/game/components/hq/agendaCard/agendaCard.tsx` with `snapshot.season.currentWeek` passed down from `hqContent.tsx`
- [x] T061 [US6] Send `agenda_item_opened` from `packages/website/game/components/hq/agendaCard/components/agendaLinkRow/agendaLinkRow.tsx` (before `feature_used`) and `packages/website/game/components/hq/agendaCard/components/agendaPressRow/agendaPressRow.tsx` (on open while unanswered), with `position` and `itemCount` from the card
- [x] T062 [P] [US6] Create `packages/website/lib/analytics/dashboards/agendaCharts.ts` (`AGENDA_CHARTS`) and spread it in `packages/website/lib/analytics/dashboards/engagementDashboard.ts` after `central_clicks_by_destination`, whose description now names the agenda (query unchanged)
- [x] T063 [P] [US6] Change the five `central.*` descriptions in `packages/website/lib/analytics/featureCatalog.ts` from "decisions strip row" to "agenda row", names unchanged
- [x] T064 [US6] Update the snapshot with `yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u` and check that the diff of `packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` holds only the four new engagement charts; then run `packages/website/lib/analytics/catalogCoverage.test.ts` green (FR-019, SC-006)

**Checkpoint**: every analytics test green; the network panel shows the events in quickstart S5 when a PostHog key is set.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: proof, gates and the check in the browser

- [x] T065 [P] Check the style rules on every new or changed file under `packages/website/game/server/data/hub/agenda/`, `packages/website/game/components/hq/agendaCard/`, `packages/website/game/hooks/useFreshCentral/`, `packages/website/lib/analytics/dashboards/agendaCharts.ts` and `packages/league/src/services/career/hasFinishedCareerGame.ts`: camelCase, no `index`, no barrel, components under 200 lines, hooks under 100, rule files under 100, types in `types.ts`, comments only for a non-obvious why
- [x] T066 Run `grep -rn -e "buildDecisionRows" -e "DecisionsStrip" -e "Your decisions" packages/website --include="*.ts" --include="*.tsx"` and expect no output. Result: two intended hits, the `hqContent.test.tsx` assertion that "Your decisions" is gone and the chart description `contracts/events.md` asks for ("antes, a faixa Your decisions")
- [x] T067 Run `yarn typecheck`, `yarn lint` and `yarn prettier --check .` at the worktree root
- [ ] T068 Run the full suites of the touched workspaces once: `yarn test:league` and `yarn test:website`. Not run here: the orchestrator runs `yarn ci:local`; the touched folders ran green
- [x] T069 Revert check, per test (constitution II): for each test added or changed in T007 to T058, revert its implementation (or, for US5, branch the card on `type`) and confirm it fails with the expected symptom, then reapply and confirm it passes; list the results for the PR's "How it was tested"
- [ ] T070 Run `specs/140-weekly-agenda/quickstart.md` S1 to S6 in the Orca browser at 360 × 640 and 1280 × 720, screenshot each beside its board, and list every deviation from the boards as intended (with the spec line) or to fix. Not run: needs the owner (shared local stack)
- [ ] T071 After the merge, `/finish-issue RED-140` runs `/sync-dashboards` to bring the four charts and the new description to Redzone's PostHog (constitution VI)

### T069 revert evidence

Each line: what was reverted (temporarily, then restored), and the test that failed. The tree was
restored after each run and the touched suites were green again (website 58 files / 350 tests,
league `services/career` 5 files / 21 tests).

| #   | Reverted                                             | Failing test (first)                                                                         |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| R01 | stadium dropped from the game reason                 | the week game item > adds the stadium when the game has one                                  |
| R02 | opponent read from the away side only                | the week game item > reads the opponent from either side                                     |
| R03 | live clock reason removed                            | the week game item > resumes a game in progress with its clock (and readAgenda resume)       |
| R04 | CTA always Play                                      | the first game item > resumes the first game in progress                                     |
| R05 | playoff titles replaced by "Week N game"             | the week game item > names the wild_card round (and the other three)                         |
| R06 | game shown outside game day / in progress            | the agenda in the Central's read > drops the game once the coach's game is finished          |
| R07 | game shown while the draft is open                   | the agenda, everything pending > lists the draft in place of the game while it is open       |
| R08 | `first_game` branch removed                          | the agenda in the Central's read > lists the first game then the press conference            |
| R09 | saved games read even with a result this season      | readAgenda > does not read them while the draft is open or once the season has a result      |
| R10 | saved games read while the game is not playable      | readAgenda > does not read them while the draft is open or once the season has a result      |
| R11 | item 0 ignores the finished-game read                | readAgenda > lists the week game for an account that finished a game in an earlier career    |
| R12 | league read counts games not completed               | hasFinishedCareerGame > is false for a new career                                            |
| R13 | league read not limited to the account               | hasFinishedCareerGame > is false for another account's game and for the base season          |
| R14 | league read not limited to a team the career coached | hasFinishedCareerGame > is false when only another team's game of the season is completed    |
| R15 | league read limited to active careers                | hasFinishedCareerGame > is true for a game completed in an ended career                      |
| R16 | goal-row clause disabled                             | hasFinishedCareerGame > is true for the old team's game after a move to another team         |
| R70 | league read always false                             | hasFinishedCareerGame > is true once a game of the career's team is completed                |
| R17 | press shown when answered                            | the agenda in the Central's read > drops the press conference once it is answered            |
| R18 | press CTA "Answer here"                              | the press item > carries a pending question, answered in place                               |
| R19 | trades shown with zero offers                        | the trades item > is absent with no offer or a closed window                                 |
| R20 | weeks left dropped                                   | the trades item > links the offers to the Trades tab with the weeks left                     |
| R21 | renewals shown with none leaving                     | the renewals item > is absent with no renewals or none leaving                               |
| R22 | best leaving player dropped                          | the renewals item > links the renewals with the best leaving player                          |
| R23 | job shown while stable                               | the job item > is absent while the job is stable                                             |
| R24 | hot seat tone normal                                 | the job item > warns on the hot seat, urgent tone                                            |
| R25 | on the clock tone normal                             | the draft item > is urgent on the clock, with the pick                                       |
| R26 | draft shown once complete                            | the draft item > is absent with no draft or a complete one                                   |
| R27 | "Week 1 waits for the draft" text                    | the draft item > says week 1 waits on the clock with no slot to name                         |
| R28 | "Draft: in progress" title                           | the draft item > is normal up next and in progress, with the next pick                       |
| R29 | roster cut item never built                          | the roster cut item > links a roster over the limit to the roster                            |
| R30 | urgency order swapped                                | the agenda, everything pending > keeps the urgency order and cuts to five                    |
| R31 | no cut to five                                       | the agenda, everything pending > keeps the urgency order and cuts to five                    |
| R32 | pending counted after the cut                        | the agenda, everything pending > keeps the urgency order and cuts to five                    |
| R33 | `rules` parameter ignored                            | the agenda, a new rule > lists the new item last and counts it                               |
| R34 | `getHub` returns an empty agenda                     | the agenda in the Central's read > opens a new career with the team's week 1 game            |
| R35 | urgent dot amber                                     | the agenda card with items > marks urgent items red and normal ones amber                    |
| R36 | row heights 44 px                                    | the agenda card with items > puts title and reason on two cut lines on a phone…              |
| R37 | title not cut on its own line                        | the agenda card with items > puts title and reason on two cut lines on a phone…              |
| R38 | pill without the count                               | the agenda card with items > counts the pending items in its pill                            |
| R39 | answered press still counted                         | the agenda card, the press answered in place > stops counting the press at once              |
| R40 | answered press dropped on a new agenda               | the agenda card, the press answered in place > keeps the answered row and the count…         |
| R41 | no empty state                                       | the agenda card with nothing pending > says so in one line… (and hqContent empty agenda)     |
| R42 | card renders link rows by a switch on `type`         | the agenda card with a type it has never seen > shows its title, reason and link             |
| R67 | reason not rendered                                  | the agenda card with items > lists one row per item in the given order…                      |
| R43 | `feature_used` removed                               | an agenda link row > counts the click with the item's feature                                |
| R44 | `feature_used` sent with a null feature              | an agenda link row > sends no feature for an item without one                                |
| R45 | `agenda_item_opened` removed from the link row       | an agenda link row, the opened event > sends agenda_item_opened, then the feature            |
| R46 | link without `min-h-11`                              | an agenda link row > links its screen with the action as label and a 44 px target            |
| R47 | press CTA label "Answer here"                        | the press row of the agenda > opens the question and the four answers in place on Answer     |
| R48 | `agenda_item_opened` removed from the press row      | the press row of the agenda, the opened event > sends agenda_item_opened once…               |
| R49 | opened event also on Show after the answer           | the press row of the agenda, the opened event > sends nothing on Show after the answer       |
| R50 | press answer not reported to the card                | the agenda card, the press answered in place > stops counting the press at once              |
| R65 | no Show/Hide once answered                           | the press row of the agenda > reads as answered and offers Show and Hide once answered       |
| R66 | `PressViewTracker` removed                           | the press row of the agenda > counts the question as shown once                              |
| R51 | `agenda_shown` on every render                       | useAgendaShown > sends nothing more for the same week with other items                       |
| R69 | `agenda_shown` on mount only                         | useAgendaShown > sends one more when the week advances                                       |
| R52 | restored read not skipped                            | useAgendaShown > sends nothing for a Central brought back with a read already shown          |
| R53 | `first_game` property always false                   | useAgendaShown > sends one agenda_shown when the card shows                                  |
| R54 | restored read not detected                           | the Central brought back from history > shows the placeholder and reads the page again       |
| R68 | every read taken as restored                         | the Central brought back from history > shows the Central for a fresh read                   |
| R55 | read marked shown at once (no macrotask)             | useFreshCentral > does not take StrictMode's second run of a fresh read as a return          |
| R56 | restore kept after a newer read                      | useFreshCentral > ends the restore when a newer read arrives                                 |
| R57 | `HqPage` shows the stale Central while restored      | the Central brought back from history > shows the placeholder and reads the page again       |
| R58 | agenda card removed from the Central's first block   | the Central > keeps the order agenda, week card…; demo league; phases; dashboardScreenAgenda |
| R59 | skeleton heights back to week card first             | the Central skeleton > puts the agenda placeholder first, then the week card one             |
| R60 | charts not spread into Engajamento                   | the agenda's charts > sit on the engagement dashboard right after the Central clicks         |
| R71 | `dau` dropped from the seen chart                    | the agenda's charts > count the coaches who saw the agenda and who opened an item, per day   |
| R61 | funnel first step without `first_game: true`         | the agenda's charts > follow the first game from the agenda to a finished game               |
| R62 | breakdown `item` dropped                             | the agenda's charts > break the opened items down by type over 90 days                       |
| R63 | breakdown `pending_count` dropped                    | the agenda's charts > break the agendas shown down by the pending count                      |
| R64 | `agenda_shown` catalog entry renamed                 | the event catalog and the dashboards > shows every event on a dashboard chart…               |

Not reverted: `app/play/dashboard/page.tsx` (the server page passing `agenda` and `readId`) has no
unit test; the quickstart's browser scenarios cover it.

### Review round 1 (after `ba1face0`)

- [x] T072 `agenda_shown` dedupes on what was sent (a module set of read ids, marked when sending, and the week last sent by the card), not on the Central's shown-reads timer: the first view after the placeholder and a week advance whose read id and week arrive in separate renders were dropped. Tests: `useAgendaShown.test.tsx` (read already sent, read marked shown before the card, separate renders, new read of the same week) and the new screen test `dashboardScreenAgendaShown.test.tsx` through `CareerProvider`, `CareerHub` and `DashboardScreen`
- [x] T073 The answered press row belongs to its read: a new read id drops it. The press row is keyed by the question's id, so a new question opens closed and its opening counts again (`agendaCardPress.test.tsx`)
- [x] T074 `agenda_item_opened`'s `position` and `item_count` count the pending rows, like the pill and `agenda_shown`: the answered press is left out (`agendaCardPress.test.tsx`; documented in `contracts/events.md`, `contracts/agendaCard.md` and research R10)
- [x] T075 Dropped the unreachable `sm:min-h-[46px]` (the 44 px CTA and the padding already make the row 52 px) and its assertion; research R9's desktop budget is 5 × 52. The normal dot uses the board's amber per theme, `#b45309` light and `#fbbf24` dark
- [x] T076 Docs: `readAgenda.ts`'s comment, research R5 and plan.md say the first-game read runs on every hub read until the season's first game is finished, one indexed `exists`

Revert rows for this round (R52 and R36 above are superseded: the hook no longer reads the shown-reads registry, and the row has no desktop height):

| #   | Reverted                                             | Failing test (first)                                                                                                                                                                                                                                                 |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R72 | read ids sent not checked                            | useAgendaShown > sends nothing for a Central brought back with a read already sent                                                                                                                                                                                   |
| R73 | the committed hook (dedupe on the shown-reads timer) | agenda_shown on the Central > is sent when the card shows after the placeholder, a macrotask later; …is sent again when the new read and the new week arrive in separate renders; useAgendaShown > sends for a read the Central marked shown before the card mounted |
| R74 | week last sent not checked                           | useAgendaShown > sends nothing for a new read of the same week while the card stays                                                                                                                                                                                  |
| R75 | answered press kept across reads                     | the agenda card, a new read > drops the answered row when a new read has no press conference                                                                                                                                                                         |
| R76 | press row keyed by type                              | the agenda card, a new read > opens a new question closed and counts its opening again                                                                                                                                                                               |
| R77 | positions counted over every row                     | the agenda card, positions after the answer > counts the rows as the pill does, without the answered press                                                                                                                                                           |
| R78 | normal dot `bg-amber-500`                            | the agenda card with items > marks urgent items red and normal ones amber                                                                                                                                                                                            |
| R79 | `sm:min-h-[46px]` back on the row                    | the agenda card with items > gives a row 52 px and puts title and reason on two cut lines on a phone, one from sm                                                                                                                                                    |

### Review round 2 (after `66c5862f`)

- [x] T077 `useAgendaShown` clears the week it last sent in a mount-only effect's cleanup, which a hidden Activity runs, and records every read id it sees: a link return to the Central in the same week (same card instance, new read) sends `agenda_shown` again, while the back button's old read and a same-week read already seen send nothing. Test: `useAgendaShownActivity.test.tsx`, which hides and shows the card in React's `<Activity>` and checks StrictMode's double effects
- [x] T078 Removed the unreachable re-insert of an answered press (`withAnswered`) and its test: the answer now applies only while its read shows, and that read always lists the press. `AnsweredPress` is the question id and the read id

| #   | Reverted                                          | Failing test (first)                                                                                                                                                                      |
| --- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R80 | week last sent not cleared on the Activity hide   | the Central kept in a hidden Activity > sends again when a link brings it back with a new read of the same week                                                                           |
| R81 | a read already seen sent once the week is cleared | the Central kept in a hidden Activity > sends nothing when the back button shows it again with its old read (also the same-week read, StrictMode, and useAgendaShown > read already sent) |
| R82 | read ids recorded only when sent                  | the Central kept in a hidden Activity > sends nothing when it comes back with a same-week read it already saw                                                                             |

R75's test ("keeps the answered row … when the same read no longer lists the press") was removed with the branch it covered.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story
- **US1 (Phase 3)**: after Foundational; the MVP
- **US2 (Phase 4)**: after US1's rules, builder and `readAgenda` (T019 to T024)
- **US3 (Phase 5)**: after US1's card and props (T028 to T031)
- **US4 (Phase 6)**: after T028
- **US5 (Phase 7)**: after T023 and T028
- **US6 (Phase 8)**: after T028; T060 also needs T047 (`wasShown`)
- **Polish (Phase 9)**: after every story

### Within Each User Story

- Tests first, seen failing; then the implementation in the listed order
- Server rules before the builder, the builder before `readAgenda` and `getHub`
- Row components before the card, the card before `HqContent`, `HqContent` before the props from the page

### Parallel Opportunities

- T003, T005 and T006 together; T004 right after T003
- US1 tests T007 to T018 together (different files)
- US1 rules T019, T021, T022 and the card constants T025 together
- After US1: US2's league read (T034, T039) beside US3's hook (T043, T047) and US6's charts (T058, T062, T063)

## Parallel Example: User Story 1

```bash
# Tests together:
Task: "weekGameItem.test.ts in packages/website/game/server/data/hub/agenda/"
Task: "decisionItems.test.ts in packages/website/game/server/data/hub/agenda/"
Task: "draftItems.test.ts in packages/website/game/server/data/hub/agenda/"
Task: "agendaCard.test.tsx in packages/website/game/components/hq/agendaCard/"

# Rules together:
Task: "weekGamePlayable.ts in packages/website/game/server/data/hub/agenda/"
Task: "decisionItems.ts in packages/website/game/server/data/hub/agenda/"
Task: "draftItems.ts in packages/website/game/server/data/hub/agenda/"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Setup and Foundational
2. US1: the agenda built on the server, the card at the top, the strip gone
3. Stop and show the owner the Central at both sizes beside the boards (mid-build checkpoint)

### Incremental Delivery

1. US1, then US2 (item 0) and US3 (resolution, back button): the three P1 stories
2. US4 and US5 (small, mostly tests)
3. US6 (events and charts), then Polish

## Notes

- The spec's clarifications were decided unattended; the owner confirms them before T007.
- No migration. No change to `hubSnapshotService.ts`.
- Do not commit; the owner reviews first.

## Task count

| Phase        | Tasks  |
| ------------ | ------ |
| Setup        | 2      |
| Foundational | 4      |
| US1          | 27     |
| US2          | 8      |
| US3          | 7      |
| US4          | 3      |
| US5          | 3      |
| US6          | 10     |
| Polish       | 7      |
| **Total**    | **71** |
