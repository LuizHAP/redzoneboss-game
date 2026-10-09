---
description: 'Task list for RED-9, the career bar and HQ'
---

# Tasks: Career Bar and HQ

**Input**: Design documents from `specs/009-career-hub/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/hub-api.md,
contracts/career-ui.md, quickstart.md

**Tests**: the constitution (Principle II) requires a test for every rule, written first and seen
failing before its code exists. Backend rules get unit tests, and the two routes get integration
tests on PGlite. The frontend gets Vitest, Testing Library and MSW tests that assert what the coach
sees and which requests reach the server; MSW fails any request a test did not register. The checks
in the running app are the quickstart steps.

**Organization**: tasks are grouped by user story. The whole `GET /api/hub/:teamId` endpoint is
foundational: it is the one request every story reads (FR-018), and its card-state rule (research
R3) serves US1, US3 and US5 at once. The stories then build the screens on it, and US3 also changes
`POST /api/schedule/advance-week`.

**Where**: every path is relative to the worktree `.worktrees/red-9` inside the repo (a sibling
folder, `endzone-simulator-red-9`, until 2026-10-08), on branch
`lpansarini/red-9-barra-da-carreira-e-central-hq`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US5)

## Rules for every task

- Read `docs/STYLE_GUIDE.md` before the first code task. camelCase folders and files named for what
  they do, no `index` file, no barrel. Components stay at or under 200 lines, services 150 and hooks 100. Types go in the unit's `types.ts`.
- Comments only for a non-obvious _why_. No task ids, FR numbers or issue keys in code.
- All copy is in English (FR-026). Copy in quotes below is the exact text.
- Never start or restart the frontend or backend servers. Quickstart steps run against the servers
  the user keeps running. Browser steps use `playwright-cli`, and the user signs in.
- Record each quickstart result under its task (pass or fail, with the command output, snapshot or
  screenshot path), as `specs/006-ci-applies-migrations/tasks.md` does.

---

## Phase 1: Setup

**Purpose**: a baseline to compare against, and the planning documents on the branch.

- [x] T001 Record the baseline in this worktree before any code change:
  - `yarn test` (pass and skip counts per workspace), `yarn typecheck`,
    `(cd packages/frontend && npx tsc --noEmit -p .)`, `yarn lint`, `yarn prettier --check .` and
    `yarn lint:arch`;
  - write the results under this task, including any failure that already exists, so T065 compares
    against them;
  - the planning documents in `specs/009-career-hub/` are not committed yet. Commit them, with this
    file, as `docs(red-9): plan and tasks for the career bar and hq`.

  Done at `913d2ca`. The worktree's `node_modules` predated the rebase onto RED-5, so `postgres`
  and `@electric-sql/pglite` were missing; `yarn install` linked them first.
  - `yarn test`: backend 1,361 passed and 5 skipped, 1 suite failed. `defensiveStats.integration.test.ts`
    timed out in `beforeAll` (60 s hook) under the full run's load, and passes alone (3 tests). The
    failure stopped `yarn workspaces foreach`, so frontend and shared ran on their own: frontend 813
    passed (74 files), shared 35 passed (2 files).
  - `yarn typecheck`, frontend `npx tsc --noEmit -p .`, `yarn lint`, `yarn prettier --check .` and
    `yarn lint:arch` (858 modules, no violation) all pass.

---

## Phase 2: Foundational (blocking)

**Purpose**: the snapshot endpoint, its shared rules and the frontend plumbing that every story
reads.

**⚠️ No user story starts before this phase is done.**

### Shared rules

- [x] T002 [P] Create `packages/shared/src/types/hub.ts` with the response types of `data-model.md`,
      field for field: `HubSnapshot`, `HubTeamSummary`, `HubTeam`, `HubSeason`, `HubRecord`,
      `HubGame`, `HubGameSide`, `HubWeekCard` (with `HubWeekCardState`), `HubStandingRow`,
      `HubRoster` and `HubTopPlayer`. Plain interfaces, no zod. Both workspaces import them as
      `@endzone/shared/types/hub` (the package's `./types/*` export). Do not add them to
      `packages/shared/src/index.ts`.

- [x] T003 [P] Move the Standings screen's division comparator to shared (research R6):
  - Write `packages/shared/src/utils/divisionOrder/divisionOrder.test.ts` first and see it fail.
    Cases: wins descending; equal wins broken by point differential descending; a full tie keeps
    the input order (stable sort); `null` wins and points count as 0.
  - Implement `divisionOrder(a, b)` in `packages/shared/src/utils/divisionOrder/divisionOrder.ts`,
    over `{ wins?: number | null; pointsFor?: number | null; pointsAgainst?: number | null }`. It is
    the comparator at `packages/frontend/src/components/standings/divisionStandings.tsx:108-113`,
    unchanged.
  - The import path is `@endzone/shared/utils/divisionOrder/divisionOrder`. Check that it resolves
    in both the backend and the frontend typecheck.

- [x] T004 Make `packages/frontend/src/components/standings/divisionStandings.tsx` sort with
      `divisionOrder`. Nothing else in the file changes (FR-015).
  - If no test pins the division order on the Standings screen, first add one to
    `packages/frontend/src/routes/standings.test.tsx`: two teams with equal wins, ordered by point
    differential. It must pass before and after the switch.

  Done: no test pinned the order, so "division order" was added. It passes with the old inline
  comparator and with `divisionOrder`, and fails with the sort replaced by `() => 0`.

### Backend: the current week

- [x] T005 [P] Extract the current-week rule (research R2):
  - Write `packages/backend/src/domains/season/findCurrentWeek/findCurrentWeek.test.ts` first.
    Cases: the earliest week with a game whose status is not `completed`, with `scheduled`,
    `in_progress` and `postponed` all counting as unfinished; every game completed gives the last
    completed week + 1; no games gives 1; input order does not matter.
  - Implement `findCurrentWeek(games: Array<{ week: number; status: GameStatus }>): number` in
    `packages/backend/src/domains/season/findCurrentWeek/findCurrentWeek.ts`.

- [x] T006 In `getCurrentSeason`
      (`packages/backend/src/controllers/scheduleController/scheduleController.ts:765-790`),
      replace the two `limit 1` queries and the inline rule with one query of `{ week, status }`
      for the season, passed to `findCurrentWeek` (FR-017).
  - `scheduleController.test.ts` must keep passing. If it mocks the two old queries, change the
    mocks to the new query and keep asserting the same returned `currentWeek`.

  Done: the success case mocked the two old queries; it now mocks the one games query and still
  asserts the season with `currentWeek: 1`. `weekInProgress.integration.test.ts` ("is still
  reported as the current week") passes on PGlite.

### Backend: pure HQ builders

Each builder has its unit test written first and seen failing. All of them live under
`packages/backend/src/domains/hub/`.

- [x] T007 Create `toHubGame/` with `toHubGame.ts`, `toHubTeamSummary.ts`, `types.ts` and
      `toHubGame.test.ts`:
  - `toHubTeamSummary(teamRow)` returns `HubTeamSummary`, with `logoUrl` set to `null` when the
    row has none;
  - `toHubGame(gameRow, teamsById, recordsById)` returns `HubGame`. A team without a record gets
    0-0-0, and a `null` score becomes 0.

- [x] T008 Create `buildDivisionTable/` with `buildDivisionTable.ts` and `buildDivisionTable.test.ts`
      (FR-015, research R6):
  - the input is the `DivisionStanding[]` that `StandingsCalculatorService.calculateDivisionStandings`
    returns (the server order), plus the teams by id;
  - it re-sorts the rows with `divisionOrder` (stable over the server order) and returns
    `HubStandingRow[]`, where `position` is the index + 1;
  - `winPercentage` comes from `packages/backend/src/domains/standings/winPercentage.ts`, and
    `pointDifferential` is `pointsFor - pointsAgainst`;
  - test cases: equal wins broken by point differential; a full tie keeps the server order; 1-0-1
    gives `0.75` (a tie counts half); a team with no stats row gets zeros.

  Done: the team is already inside each `DivisionStanding`, so the builder takes only the
  standings; a separate teams-by-id map would carry nothing new.

- [x] T009 [P] Create `lineupStrength/` with `lineupStrength.ts` and `lineupStrength.test.ts`
      (research R7):
  - the rounded mean `overallRating` of the players with `isStarter`, when the team has any;
  - otherwise, the rounded mean over every id that `determineStarters` returns in `offense`,
    `defense` and `specialTeams`, dropping empty ids and counting a repeated id once;
  - 0 for an empty roster;
  - in `packages/backend/src/simulation/roster/starterSelector.ts`, widen the parameter of
    `determineStarters`, `findBest` and `findSecondBest` to
    `Array<Pick<SimulationPlayer, 'id' | 'position' | 'overallRating'>>`. Types only; the
    behavior does not change, and the existing simulation tests keep passing;
  - test cases: starters set; no starters, where WR1 is picked again as WR3 and still counts once;
    rounding; empty roster.

- [x] T010 [P] Create `summarizeRoster/` with `summarizeRoster.ts` and `summarizeRoster.test.ts`
      (FR-008, research R8):
  - `count` covers all of the team's players, whatever their status;
  - `averageOverall` is rounded, and 0 with no players;
  - `topPlayers` holds the three highest overall, ties broken by last name ascending;
  - `payroll` is the sum of `salary`, as `SalaryCapService` sums it; `salaryCap` is passed in;
  - test cases include a tie on overall and a payroll over the cap, returned as it is.

- [x] T011 [P] Create `buildWeekCard/` with `buildWeekCard.ts`, `types.ts` and
      `buildWeekCard.test.ts` (FR-009, research R3). Input: the current week, the team's `HubGame`s
      for the season and the strength of the current week's game (or `null`). Output:
      `HubWeekCard`.
  - `nextGame` is the team's earliest game after the current week whose status is not
    `completed`.
  - One test per row of R3's table: `scheduled` and `postponed` give `gameDay`; `in_progress`
    gives `inProgress`; `completed` with or without a next game gives `weekDone`; no game this week
    with a next game gives `weekDone` with `game: null` (the bye); no game and no next game gives
    `noGames`.
  - `strength` is set only in `gameDay` and `inProgress`.
  - A week-18 playoff game is `gameDay`.

- [x] T012 Create `buildHubSnapshot/` with `buildHubSnapshot.ts`, `types.ts` and
      `buildHubSnapshot.test.ts` (FR-018). It takes everything the loader read and returns
      `HubSnapshot`, following `data-model.md`:
  - `season.currentWeek` comes from `findCurrentWeek` over every game of the season;
  - `record` comes from the team's `team_stats` row (zeros when missing), and `divisionPosition`
    is the team's `position` in `division`;
  - `weekGames` holds every game of the current week, ordered by `scheduledDate`, then by home
    abbreviation;
  - `results` holds the team's `completed` games, newest week first, at most 5;
  - `upcoming` holds the team's games that are not `completed`, ordered by week, at most 5;
  - `weekCard` comes from `buildWeekCard`, with both strengths from `lineupStrength` when the
    current week has a game;
  - `roster` comes from `summarizeRoster`;
  - with no season, `season` and `weekCard` are `null`, the lists are empty, `record` is zeros and
    `divisionPosition` is `null`;
  - if the file passes 150 lines, move the three list selections into
    `buildHubSnapshot/selectTeamGames.ts`.

  Done: the three selections live in `selectTeamGames.ts` from the start. With no season,
  `division` is empty too, as the data model's "the lists are empty". 36 tests pass across
  `domains/hub`.

- [x] T013 Create the loader `packages/backend/src/services/hub/hubSnapshotService.ts` and
      `packages/backend/src/services/hub/types.ts`. `loadHubSnapshot(teamId)` returns `null` when
      the team does not exist, and otherwise a `HubSnapshot` from `buildHubSnapshot`. It reads:
  - the team and its stadium;
  - the season, through `resolveCurrentSeasonId()` (`packages/backend/src/services/season/resolveCurrentSeasonId.ts`);
  - all 32 teams once, every game of the season in one query and the season's `team_stats` in one
    query;
  - the division standings through `StandingsCalculatorService.calculateDivisionStandings`, built
    with the same repositories as `packages/backend/src/controllers/standingsController/standingsController.ts:95`;
  - the team's players, plus the opponent's players only when the current week has a game;
  - the cap from `DrizzleLeagueRulesRepository.getRules()`.

  There is no query per game, and the file stays under 150 lines.

  Done: 139 lines. `services/hub/types.ts` was not created: the loader's shapes are the builders'
  input types, so it would hold nothing. The queries run one after another, not in
  `Promise.all`, because PGlite has one connection.

### Backend: the route

- [x] T014 Write `packages/backend/src/controllers/hubController/hubController.integration.test.ts`
      first and see it fail, because the route does not exist yet:
  - Use PGlite with `initTestDatabase({ seed: false, referenceData: true })`. The suite inserts its
    own season, pins it in `game_settings` (`id = 'default'`), and inserts its own games and
    `team_stats`.
  - Use supertest against an Express app that mounts `hubRouter` at `/api/hub`, `scheduleRouter` at
    `/api/schedule` and `standingsRouter` at `/api/standings`, with `errorHandler`, as
    `packages/backend/src/routes/stadiums.test.ts` does, but without mocks.
  - Cases:
    1. Game day: 200 with the `{ success, data }` envelope. `season.currentWeek` equals
       `GET /api/schedule/season/current`'s `currentWeek`. `weekCard.state` is `gameDay`, with both
       strengths. `weekGames` holds every inserted game of the week. `division` lists the four
       teams in `divisionOrder`, and `record.divisionPosition` is the team's position there.
    2. The user's game `in_progress` gives `inProgress`.
    3. The user's game `completed` while other games of the week are not gives `weekDone`, with
       the result and `nextGame`.
    4. Bye: no user game in the current week while other games exist gives `weekDone`, with
       `game: null` and `nextGame` set.
    5. No game left for the team gives `noGames`.
    6. Playoffs: with season status `playoffs`, a team with a week-18 game gets `gameDay`, and a
       team without one gets `noGames`.
    7. No season (no season row, empty `game_settings`): `season` and `weekCard` are `null`, the
       lists are empty, `record` is zeros and `divisionPosition` is `null`.
    8. Unknown team: 404 with `error.message` "Team not found".
    9. Every `record` inside a `HubGame` equals that team's row in `GET /api/standings`.
    10. `results` holds at most 5 games, newest first, and `upcoming` at most 5.

- [x] T015 Make T014 pass:
  - `packages/backend/src/controllers/hubController/hubController.ts`: `getHub(req, res)` calls
    `loadHubSnapshot`, throws `NotFoundError('Team not found')` on `null` and otherwise answers
    `res.json({ success: true, data })`;
  - `packages/backend/src/routes/hub.ts`: `hubRouter.get('/:teamId', asyncHandler(getHub))`, as
    the other routers wrap their handlers;
  - `packages/backend/src/routes/routes.ts`: add `router.use('/hub', hubRouter)`;
  - `yarn lint:arch` passes.

  Done: T014 failed on the missing `@/routes/hub`, then its 10 cases pass. The fixture helpers
  sit in `hubController/hubSeasonFixture.ts` to keep the test under 300 lines. Breaking a rule on
  purpose fails its case: a bye mapped to `noGames`, and the division left in the server's order
  (the fixture ties GB and MIN on wins, GB ahead on points for and behind on differential, so the
  two orders differ). `yarn lint:arch` passes (903 modules).

  Checkpoint: the curl waits for the user's servers. Nothing listened on 3001 or 5173 at the
  time, and the running stack must be this worktree's.

  Checkpoint passed later on 2026-10-08, with the user's stack running from this worktree:
  `GET /api/hub/team-gb` answered 200 (the server needs an `Origin` header, CORS).

  On 2026-10-08 a read-only script called `loadHubSnapshot` against the local database (fresh
  `season-2026`, nothing played, no season pinned in `game_settings`) with no server: 78 ms and
  14 KB for `team-gb`. It returned week 1 game day, CIN @ GB, next game week 2 @ CAR, 16 week
  games, 5 upcoming, the division at 0-0-0 in the server's order, and 56 players with a $673.2M
  payroll (RED-13). Strengths mostly read 82 against 82, but vary between matchups (NYG 80 @ CLE
  83, SF 81 @ TEN 82): the reference starters sit close together. `team-nope` returns `null`.
  The worktree had no `.env` or `.env.development.local`; both were copied from the main
  checkout so a stack started here reaches the same local Supabase.

### Frontend: plumbing

- [x] T016 [P] Create `packages/frontend/src/__tests__/mocks/hubSnapshot.ts`:
      `makeHubSnapshot(overrides?)` returns a complete game-day `HubSnapshot` for Green Bay in week
      7 of 2026, with the values of `contracts/hub-api.md`'s example: four division rows, 16 week
      games, 5 results, 5 upcoming games and three top players. Every frontend test of this feature
      builds its snapshots from it and registers its own handler with `server.use`.

- [x] T017 [P] Create `packages/frontend/src/services/hubApi/hubApi.ts` and `hubApi.test.ts`:
  - `fetchHubSnapshot(teamId): Promise<HubSnapshot>` requests `${API_BASE_URL}/hub/${teamId}`,
    with `API_BASE_URL` from `@endzone/shared/constants/app` as the routes use it;
  - it throws an `Error` carrying the envelope's `error.message` on a non-2xx response or
    `success: false`;
  - MSW test cases: 200 returns `data`; 404 throws "Team not found"; a network error throws.

- [x] T018 [P] Create `packages/frontend/src/lib/career/careerPaths.ts` with
      `CAREER_PATHS = ['/dashboard', '/roster', '/schedule', '/standings']` and
      `isCareerPath(pathname)`. The provider and the bar both use it (FR-001, FR-004).

- [x] T019 Create the career provider (research R9), test first:
  - Write `packages/frontend/src/lib/career/careerProvider.test.tsx` first. Mock
    `@tanstack/react-router`'s `useRouterState` to control the pathname, and `@/lib/franchise`'s
    `useFranchise` to control the selected team. Cases:
    - one `GET /api/hub/:teamId` each time the pathname changes to a career path;
    - no request on any other path, or with no team selected;
    - `status` is `loading` only until the first snapshot arrives;
    - during a reload the previous snapshot stays and `status` stays `ready`;
    - a failure sets `status: 'error'` and `error` to the message;
    - `reload()` after an error loads again;
    - a response for a team that is no longer selected is dropped.
  - Implement `packages/frontend/src/lib/career/careerProvider.tsx`, exporting `CareerProvider` and
    `useCareer()` in the same file, as `packages/frontend/src/lib/franchise.tsx` does. Put the
    context value in `packages/frontend/src/lib/career/types.ts`:
    `{ snapshot, status: 'idle' | 'loading' | 'ready' | 'error', error, reload }`.

  Done: 6 tests. `status` is derived from the stored snapshot and failure, and state is set only in
  the request's callbacks, because `react-hooks/set-state-in-effect` rejects a synchronous
  `setState` reached from the effect.

- [x] T020 Wrap `<Outlet />` in `<CareerProvider>` in `packages/frontend/src/routes/__root.tsx`.
      Nothing on screen changes yet.

- [x] T021 [P] Create `packages/frontend/src/components/team/teamMark/teamMark.tsx`, `types.ts` and
      `teamMark.test.tsx` (FR-002, FR-007, edge case "a team without a logo"):
  - with `logoUrl`, an `<img>` with alt "{city} {name}";
  - otherwise, the abbreviation in `secondaryColor` on a `primaryColor` background;
  - a `size` prop of `'sm' | 'md' | 'lg'`;
  - the test covers both branches.

  Done: the abbreviation fallback has `role="img"` and the label, so a screen reader names it as
  it names the logo.

**Checkpoint**: `yarn workspace @endzone/backend run test hubController` passes. Once the running
backend has reloaded, `curl -s localhost:3001/api/hub/team-gb | jq '.data.weekCard.state'` answers.

---

## Phase 3: User Story 1 - See my week and play my game from HQ (Priority: P1) 🎯 MVP

**Goal**: `/dashboard` becomes HQ. The week's game card shows the matchup, and Play or Resume opens
the live game.

**Independent Test**: with a season in progress and the user's game of the current week not
played, open HQ, check the matchup against the Schedule screen, press Play and land on that game.

- [x] T022 [P] [US1] Create `packages/frontend/src/lib/career/divisionPositionLabel.ts` and its test:
      `(position, conference, division)` returns "1st in NFC North", "2nd in NFC North", "3rd in
      NFC North" or "4th in NFC North", and `null` for a `null` position. The week's game card and
      the team card both use it.

- [x] T023 [US1] Write `packages/frontend/src/components/hq/weekGameCard/weekGameCard.test.tsx` first
      (FR-009, FR-010):
  - `gameDay`: the root has `data-testid="week-game-card"` and `data-state="gameDay"`. It shows
    "Week 7", the opponent's full name, "vs" when the user is home or "@" when away, both records
    as W-L-T, both strengths and "2nd in NFC North". Pressing "Play" calls `onOpenGame` with
    `game.id`.
  - `inProgress`: the game is marked "Live", and "Resume" replaces "Play" and calls `onOpenGame`
    with the same id.

- [x] T024 [P] [US1] Create
      `packages/frontend/src/components/hq/weekGameCard/components/strengthBar/strengthBar.tsx`:
      both teams' strengths as numbers and one bar split in proportion, each side in its team's
      primary color.

- [x] T025 [US1] Create `packages/frontend/src/components/hq/weekGameCard/weekGameCard.tsx`, `types.ts`
      and `components/gameDayView/gameDayView.tsx`:
  - `gameDayView` renders both `gameDay` and `inProgress`, with a `live` flag and the action label;
  - the card switches on `weekCard.state`. `weekDone` and `noGames` render nothing until T043 and
    T058 add them;
  - props: `weekCard`, the user's team id, the division label from `divisionPositionLabel` and
    `onOpenGame(gameId)`;
  - records print as W-L-T always. Do not use `formatRecord`, which drops a zero tie.
  - T023 passes.

- [x] T026 [US1] Rewrite `packages/frontend/src/routes/dashboard.test.tsx` for HQ first and see it
      fail against the old dashboard:
  - keep the existing mock of `@tanstack/react-router`, and add `useRouterState` returning
    `/dashboard`;
  - render the route component inside `CareerProvider`, with MSW serving `makeHubSnapshot()`;
  - cases:
    - no team selected navigates to `/franchise` (kept from the old test);
    - game day shows the matchup, and "Play" navigates to `/game/$gameId` with the snapshot's game
      id (AS-1, AS-3);
    - in progress, "Resume" navigates to the same game (AS-2);
    - exactly one `GET /api/hub/team-gb` is sent, and nothing else (FR-018).

- [x] T027 [US1] Create `packages/frontend/src/components/hq/hqPage/hqPage.tsx` and `types.ts` (research
      R11):
  - the root keeps `data-testid="dashboard-page"` for the Playwright specs;
  - the layout is a `flex flex-col` container that becomes `lg:grid lg:grid-cols-[1fr_2fr_1.2fr]`;
  - it has three column wrappers (left, center, right), each `contents lg:flex lg:flex-col`;
  - for now, only `WeekGameCard` sits in the center column, with `order-1`;
  - `onOpenGame` navigates to `/game/$gameId`;
  - it renders the content only when `useCareer()` has a snapshot with a season. Until T059 adds
    the other page states, any other case renders only the root.

- [x] T028 [US1] Rewrite `packages/frontend/src/routes/dashboard.tsx` (FR-006, FR-022):
  - keep `createFileRoute('/dashboard')` and the no-team guard, which waits for the franchise to
    load and then navigates to `/franchise` with `search: {}`;
  - render `<HqPage />`;
  - everything else in the old file goes: the six chained requests, the quick actions, Start season
    and the development tools. US5 brings Start season and the tools back from
    `git show 040802b:packages/frontend/src/routes/dashboard.tsx`;
  - T026 passes.

  Done: T026's three HQ cases failed against the old dashboard (the guard cases passed), then all
  five pass. The old dashboard's `onboarding_completed` write went too: nothing reads it, and the
  onboarding provider already turns the tutorial off. `hqPage/types.ts` was not created: the page
  takes no props.

- [x] T029 [US1] Run quickstart steps 3.1 (the week's game card part), 3.5 and 4 in the running
      app, and record the evidence here. For step 4, write down what Resume does, as research R12
      decided.

  Partial, 2026-10-08, in a headless `playwright-cli` session with a local-only account
  (`claude_red9`):
  - 3.1, card part: pass. Week 1, GB vs CIN, both 0-0-0, strengths 82/82, "3rd in NFC North",
    Play. Later, after the user played week 1: week 2, GB @ CAR, 1-0-0 each, 82/83.
  - 3.5 and 4 not run yet: Play and Resume open the live game, which changes the season the user
    was playing at the same time.

  Completed later the same day, with the user's go-ahead:
  - 3.5: Play on week 2 (GB @ CAR) opened `/game/6cd6ea63-…`, the card's game id; no bar there.
  - 4: after the kickoff and 27 plays (CAR 7-0, 1st quarter) HQ showed the card `inProgress`,
    "Live" and Resume. Resume opened the same game, and the live game reset it as R12 decided:
    `scheduled`, 0-0, no plays, coin toss again.

**Checkpoint (MVP)**: HQ shows the week's game and Play or Resume opens it. Show the user a
screenshot of HQ before going on. Between this phase and US5, `/dashboard` has no Start season and
no development tools.

---

## Phase 4: User Story 2 - Move between career screens with the career bar (Priority: P2)

**Goal**: a sticky bar with the team, the moment of the season and four tabs, on the four career
screens only.

**Independent Test**: from each of the four screens, use the bar to reach the other three, and
check that the bar shows the same team, week and record everywhere.

- [x] T030 [P] [US2] Create `packages/frontend/src/components/career/careerBar/phaseLabel.ts` and
      `phaseLabel.test.ts` (research R10): `regular` is "Regular Season", `playoffs` "Playoffs",
      `upcoming` "Upcoming", `preseason` "Preseason" and `completed` "Completed".

- [x] T031 [US2] Write `packages/frontend/src/components/career/careerBar/careerBar.test.tsx` first
      (FR-001 to FR-005):
  - on `/dashboard`, the root has `data-testid="career-bar"`, and the bar shows the team mark,
    "Green Bay Packers" and "Week 7 · 2026 Regular Season · 3-3-0";
  - a `playoffs` season shows "Playoffs";
  - a `null` season hides the week line and keeps the tabs;
  - the tabs are exactly HQ, Roster, Schedule and Standings, in that order, with no Front Office or
    Market;
  - the current path's tab has `aria-current="page"`;
  - nothing renders on `/game/abc`, `/login`, `/signup`, `/franchise`, `/profile`, `/help`,
    `/about` or `/`, or with no team selected;
  - before the first snapshot, and after an error, only the tabs render.

- [x] T032 [US2] Create
      `packages/frontend/src/components/career/careerBar/components/careerTabs/careerTabs.tsx`
      (FR-003, SC-006):
  - router `Link`s to `/dashboard`, `/roster`, `/schedule` and `/standings`, with `activeProps`
    for the active style (the router sets `aria-current="page"` on an active link);
  - the strip is `overflow-x-auto` with no wrapping, so below `sm` it scrolls inside the bar.

- [x] T033 [US2] Create `packages/frontend/src/components/career/careerBar/careerBar.tsx` and
      `types.ts`:
  - it renders `null` unless `isCareerPath(pathname)` and a team is selected;
  - it is `sticky top-14`, under the 56 px header, with a z-index under the header's `z-50`;
  - it shows `TeamMark` (`sm`), `{city} {name}`, the week line
    "Week {currentWeek} · {year} {phaseLabel} · {W}-{L}-{T}" and `CareerTabs`;
  - T031 passes.

  Done: 19 cases pass, on a real memory router, so `aria-current="page"` is the router's own. The
  identity shows only while `status` is `ready`. `careerBar/types.ts` was not created: the bar
  takes no props.

  In the running app (2026-10-08) the bar, and the app header with it, scrolled away: `html, body`
  had `overflow-x: hidden` in `styles/globals.css`, which makes body a scroll container that never
  scrolls, so no `position: sticky` element sticks. FR-001 needs the bar to stay, so the rule is
  now `overflow-x: clip`: it still stops sideways scrolling and creates no scroll container. With
  the page scrolled, the header's top is 0 and the bar's 56. `styles/globals.test.ts` guards the
  rule (jsdom has no layout); it failed on `hidden` and passes on `clip`.

- [x] T034 [US2] Render `<CareerBar />` right under the `<header>` in
      `packages/frontend/src/routes/__root.tsx`, inside `CareerProvider`. The visibility rule lives
      in the bar, so the root only places it.

- [x] T035 [US2] Run quickstart steps 3.1 (the bar part), 3.3 and 3.4 in the running app, and record
      the evidence here.

  Done 2026-10-08:
  - 3.1, bar part: mark, "Green Bay Packers", "Week 2 · 2026 Regular Season · 1-0-0", HQ active.
  - 3.3: HQ → Roster → Schedule → Standings → HQ through the bar; each tab opened its screen, the
    active tab (`aria-current`) followed, and the week line stayed the same.
  - 3.4: no bar on `/game/abc`, `/profile`, `/help`, `/about` and `/franchise?change=true`.
    `/franchise`, `/login` and `/` send a signed-in user with a team to `/dashboard`, as before.
    Non-GET API requests were aborted in that session, so no screen changed the season.
  - Sticky: the bar and the header scrolled away until `globals.css` moved to `overflow-x: clip`
    (see T031).

**Checkpoint**: the bar works on the four screens, and the screens' own headers and "Dashboard"
buttons are unchanged (research R10).

---

## Phase 5: User Story 3 - Advance when my week is done, including bye weeks (Priority: P3)

**Goal**: in the week done state, including a bye, HQ advances the season by week number and
reloads on the new week.

**Independent Test**: in a week where the user's team has a bye, open HQ, advance, and check that HQ
now shows the following week with that week's game.

### Server: advance by week

- [x] T036 [US3] Write
      `packages/backend/src/controllers/scheduleController/advanceWeekByNumber.integration.test.ts`
      first and see it fail. Use PGlite with `initTestDatabase({ seed: false, referenceData: true })`
      and the suite's own season and games, and supertest through `scheduleRouter` with
      `errorHandler`. Cases, from `contracts/hub-api.md`'s table:
  - `week` set to `"3"`, `0`, `-1` or `1.5` gives 400, and nothing changes;
  - a week with a `scheduled` or `in_progress` game gives 409. The message names the week and the
    count, and the stored `current_week` is unchanged;
  - every game of the week `completed` gives 200 with `previousWeek: week` and
    `currentWeek: week + 1`. The stored `current_week` is `week + 1`, even when the stored value
    was stale (stored 1, `week` 3);
  - the same `week` sent again gives 200, and the stored value stays `week + 1`;
  - a week with no games gives 200 and advances;
  - without `week`, `packages/backend/src/services/backgroundGameSimulation/__tests__/advanceWeekGuard.integration.test.ts`
    still passes unchanged.

- [x] T037 [US3] In `advanceWeek` (`packages/backend/src/controllers/scheduleController/scheduleController.ts:1111`),
      read an optional `week` from the body (FR-011, research R4):
  - when it is present and not a positive integer, throw `BadRequestError`;
  - when it is present, it is the week being closed instead of `seasons.current_week`. Throw
    `ConflictError` when any game of that week is not `completed`. The rest runs as today with that
    week: `stopWeekSimulation`, the stats recalculation and
    `seasonManagementService.advanceWeek(seasonId, week, …)`, which stores `week + 1`;
  - without `week`, nothing changes;
  - T036 passes.

  Done: T036's 11 cases failed first, then pass, and `advanceWeekGuard` passes unchanged. A
  `postponed` game also blocks the week, and `week: null` counts as present and answers 400.

### Client: the advance flow by week

- [x] T038 [P] [US3] Write the flow tests first: update
      `packages/frontend/src/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek.test.ts` and create
      `packages/frontend/src/hooks/useAdvanceToNextWeek/advanceWeekFlow.test.ts` (FR-011, FR-012).
      Cases:
  - Started from `{ week: 7 }`: no `GET /api/games/:id`. The requests run in order: week 7, then
    `simulate` for every `scheduled` game with none skipped, then `accelerate-background-simulation`,
    then `advance-week` with body `{ "week": 7 }`. The flow shows today's progress messages and
    resolves to `{ ok: true, week: 8 }`.
  - Started from `{ gameId }`: it reads the game's week first and skips that game in the
    simulations, as today.
  - `advance-week` answering 409 resolves to `{ ok: false, message }`, with the server's
    `error.message`.
  - A failed week request resolves to `{ ok: false }` and never calls `advance-week`.
  - In the hook, a second `advance()` while one runs sends no request. `isAdvancing` is `false`
    once the flow ends. `failure` is set on failure and cleared on the next attempt.
  - Update the old expectations that relied on the flow navigating by itself.

- [x] T039 [US3] Change the flow in `packages/frontend/src/hooks/useAdvanceToNextWeek/` to make the
      flow cases of T038 pass:
  - `types.ts`: `AdvanceWeekStart = { week: number } | { gameId: string }` and
    `AdvanceWeekResult = { ok: true; week: number } | { ok: false; message: string }`;
  - `advanceWeekFlow.ts`: `runAdvanceWeekFlow({ start, setMessage })` returns `AdvanceWeekResult`
    and no longer navigates;
  - `simulateRemainingGames.ts`: `gameId` becomes optional;
  - `advanceSeasonWeek.ts`: it sends `{ week }` as JSON and returns the result. On failure it reads
    the envelope's `error.message` and keeps today's "Error advancing week" message;
  - leave the existing log lines of unchanged code alone.

- [x] T040 [US3] Rework `packages/frontend/src/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek.ts` to
      make the hook cases of T038 pass:
  - it takes no params and returns
    `{ advance(start): Promise<AdvanceWeekResult | null>, isAdvancing, advanceMessage, failure }`;
  - a ref ignores a call while one runs, and that call returns `null`;
  - `isAdvancing` resets when the flow ends;
  - the file stays under 100 lines.

- [x] T041 [US3] Update `packages/frontend/src/hooks/useLiveGameBroadcast/usePostGameAdvance.ts` to
      call `advance({ gameId })` and then go to the dashboard after 1 s, whatever the result. That
      keeps today's post-game behavior; the one difference is that an early failure now also waits
      1 s.
  - Add `usePostGameAdvance.test.ts` next to it, with fake timers: it navigates 1 s after a
    success and 1 s after a failure.
  - `useLiveGameBroadcast.test.ts` keeps passing.

  Done: T038's 12 cases and T041's 2 failed first, then pass. The hook now ends `isAdvancing` with
  the flow, so the post-game hook reports busy from the press until it leaves, as the final screen
  did before. The flow and hook tests stub `fetch`, as the existing hook test did.

### HQ: week done

- [x] T042 [US3] Write the week done tests first:
  - In `packages/frontend/src/components/hq/weekGameCard/weekGameCard.test.tsx`:
    - `weekDone` after a game shows "W 27-20 vs NO", with the user's score first, plus the "L", "T"
      and away "@" variants;
    - a bye shows "Bye week";
    - "Next: Week 8 @ CHI" shows when there is a next game, and no Next line when there is none;
    - the button has `data-testid="hq-advance-button"` and reads "Advance to week 8";
    - while advancing, it is disabled and shows the progress text;
    - on failure, the card shows "The week did not advance.", the reason and "Try again", which
      calls advance again.
  - In `packages/frontend/src/routes/dashboard.test.tsx`:
    - from a bye snapshot, pressing Advance sends the week, simulate, accelerate and
      `advance-week` `{ week }` requests, reloads the hub, and the week-8 game card shows (AS-3);
    - a second press during the run sends nothing;
    - `advance-week` answering 500 shows the failure while the rest of HQ stays rendered (AS-4).

- [x] T043 [US3] Create
      `packages/frontend/src/components/hq/weekGameCard/components/weekDoneView/weekDoneView.tsx`
      and wire the `weekDone` state into `weekGameCard.tsx`:
  - in `hqPage.tsx`, `onAdvance` calls `advance({ week: snapshot.season.currentWeek })` from
    `useAdvanceToNextWeek`, then `reload()` on `{ ok: true }`;
  - the card gets `isAdvancing`, `advanceMessage` and `failure`;
  - if `hqPage.tsx` passes 200 lines, move the content layout into
    `packages/frontend/src/components/hq/hqPage/components/hqContent/hqContent.tsx`;
  - T042 passes.

  Done: T042's card cases (8 of 9; the no-next-line case passed trivially before the view existed)
  and its 3 HQ cases failed first, then pass. The double press is covered twice: the ref in the
  hook and the disabled button. On failure the card swaps the advance button for "Try again".

- [x] T044 [US3] Run quickstart steps 5, 6 and 7 in the running app, and record the evidence here,
      including the `select current_week` result of step 5.

  Partial, 2026-10-08:
  - 5: "Sim to End" on week 2 ended GB 27-20 @ CAR and, with it, the other 15 games of the week.
    HQ then showed week 3 in game day (GB 2-0-0 @ MIA) with "W 27-20 @ CAR · Week 2" in Recent
    results, not a week-done card; stored `current_week` stayed 2. That follows FR-017: once
    every game of a week is final, the current week is the next one, so the card shows week done
    after a game only while other games of the week are unfinished (US3 AS-1, covered by the
    tests). Quickstart step 5's script assumed the other games would still be running.
  - 6, 7 and the advance with a double press not run: step 6's SQL (move GB's game to week 17)
    was refused by the agent's permission classifier as a destructive local change, and 7 needs
    the week-done state 6 creates.
  - 6, later: the user ran step 6's SQL (`UPDATE 1`). HQ showed week 3 `weekDone`: "Bye week",
    "Next: Week 4 @ DAL", "Advance to week 4" (screenshot `hq-desktop-bye.png`).
  - Advance, double-clicked: the flow read week 3 and simulated 6 of the 15 games (200), then the
    user's `yarn dev` stopped (nothing on 3001 or 5173) and every later request failed with
    `ERR_CONNECTION_REFUSED`, `advance-week` included. The card showed "The week did not
    advance.", "Failed to fetch" and Try again; the stored week stayed 2. That is step 7's
    failure state, reached by the server going away instead of a blocked URL. The rest of step 6,
    Try again and step 8.2 wait for the stack to run again.

  Finished after the stack came back (from `.worktrees/red-9`):
  - 6: HQ reloaded on the same bye ("Advance to week 4"; 6 of week 3's games final). A double
    click ran the flow once: 1 `GET /schedule/week/3`, the 9 remaining simulations, 1 accelerate,
    1 `advance-week`, 1 hub reload. HQ showed week 4 in game day (GB @ DAL), the bar "Week 4 ·
    2026 Regular Season · 2-0-0", and `select current_week` returned 4, not 5.
  - 7: a second bye (week 4) with `advance-week` aborted in the browser → "The week did not
    advance.", "Failed to fetch", Try again; the other six blocks and the bar's tabs stayed; the
    stored week stayed 4. Unblocked, Try again moved HQ to week 5 (GB vs NO); stored week 5.

**Checkpoint**: a bye week advances from HQ (SC-002), and a double press advances only once.

---

## Phase 6: User Story 4 - Follow my team, my division and the league (Priority: P4)

**Goal**: the six context blocks around the week's game card.

**Independent Test**: with a season in progress, compare every block of HQ against the Roster,
Schedule and Standings screens for the same week.

Each block lives in `packages/frontend/src/components/hq/<block>/`, as `<block>.tsx`, `types.ts` and
`<block>.test.tsx`. The test is written first and asserts the copy of `contracts/career-ui.md`.

- [x] T045 [P] [US4] `packages/frontend/src/components/hq/teamCard/teamCard.tsx` (FR-007):
  - `TeamMark` (`md`), "Green Bay Packers" and "NFC North";
  - "Lambeau Field · 81,441", with `toLocaleString('en-US')`. The line is hidden when `stadium` is
    `null`;
  - the record as W-L-T, and "2nd in NFC North" from `divisionPositionLabel`.

- [x] T046 [P] [US4] `packages/frontend/src/components/hq/rosterPulse/rosterPulse.tsx` (FR-008):
  - the player count and "Avg OVR 68";
  - the top three rows: position, "#10", full name and overall;
  - payroll and cap as "$646.6M / $255.4M", over the cap included. Use a local one-decimal
    millions formatter, because `formatSalary` prints two decimals and other screens rely on it;
  - a "Roster" link to `/roster`.

- [x] T047 [P] [US4] `packages/frontend/src/components/hq/aroundTheLeague/aroundTheLeague.tsx` (FR-013): one row per game of `weekGames`, as "away @ home"
      abbreviations with both scores and the status label: Scheduled, Live, Final or Postponed.

- [x] T048 [P] [US4] `packages/frontend/src/components/hq/recentResults/recentResults.tsx` (FR-014):
  - up to 5 rows, newest first, as "W", "L" or "T", the score with the user's points first, "vs" or
    "@" and the opponent's abbreviation, and "Week 6";
  - with no results, "No games played yet";
  - the row component is exported from its own file,
    `recentResults/components/resultRow/resultRow.tsx`, because T050 reuses it.

- [x] T049 [P] [US4] `packages/frontend/src/components/hq/divisionTable/divisionTable.tsx` (FR-015):
  - four rows in `division` order (the server already ordered them), each with the mark, the
    abbreviation, W-L-T, the PCT as ".667" or "1.000", and the differential as "+30", "0" or "-12";
  - the user's row has `aria-current="true"` and a highlight;
  - a "Standings" link to `/standings`.

- [x] T050 [P] [US4] `packages/frontend/src/components/hq/teamCalendar/teamCalendar.tsx` (FR-016):
  - Radix tabs from `packages/frontend/src/components/ui/tabs.tsx`, named "Upcoming" and "Results";
  - Upcoming has up to 5 rows: "Week 8", "vs" or "@", the opponent and the date as "Oct 18". The
    date is formatted with `timeZone: 'UTC'`, because the stored date is a plain ISO date and BRT
    would show the day before;
  - Results reuses `resultRow`;
  - a "Schedule" link to `/schedule`.

- [x] T051 [US4] Place the blocks in `packages/frontend/src/components/hq/hqPage/hqPage.tsx` (or `hqContent.tsx`, if T043 split it) with
      the mobile order of FR-024:
  - left column: `teamCard` with `order-3`, `rosterPulse` with `order-7`;
  - center column: `weekGameCard` with `order-1`, `aroundTheLeague` with `order-4`,
    `recentResults` with `order-5`;
  - right column: `divisionTable` with `order-2`, `teamCalendar` with `order-6`.

  Extend `packages/frontend/src/routes/dashboard.test.tsx`: the seven blocks render from one hub
  request, and the Roster, Schedule and Standings links point to their screens (AS-5).

  Done: the six block tests failed before their components existed, then pass (34 in
  `components/hq`, 9 in the route test). The blocks share a frame, `hq/hqBlock/`, with the title
  and the optional link. The layout moved to `hqPage/components/hqContent/hqContent.tsx` now,
  ahead of US5's state switch.

- [x] T052 [US4] Run quickstart steps 2, 3.2 and 9 in the running app, and record the evidence here:
  - for SC-003, also record
    `curl -s -o /dev/null -w '%{time_total}\n' localhost:3001/api/hub/team-gb` and the time until HQ
    shows its content;
  - for SC-004, write down any difference in the PCT column. Research R6 expects one only when a
    division has a tie, and that is not a RED-9 defect.

  Done 2026-10-08, week 2 of `season-2026`:
  - Step 2: hub `currentWeek` 2 = schedule's 2; 16 week games; division MIN +14, CHI +10, GB +1,
    DET -10 (the server sent GB, MIN, CHI, DET; the hub re-sorts like the screen); `team-nope` 404.
  - Step 3.2: Standings' NFC North card lists MIN, CHI, GB, DET with the same W-L-T and +/-; the
    next five games match `GET /api/schedule/team/team-gb` (weeks 2-6, dates included).
  - SC-004, PCT: Standings prints .000 for the three 1-0-0 teams, HQ 1.000. The screen's
    `(wins / total).toFixed(3).slice(1)` turns 1.000 into ".000", a second bug in the function R6
    flagged; added to RED-38.
  - SC-003: hub request 8.5 ms by curl, 16-27 ms in the page; HQ's content shows 306-358 ms after
    navigation (three loads, dev server).
  - Step 9: at 400 px the order is week's game card, division, team, around the league, recent
    results, calendar, roster pulse; `scrollWidth` 400. At 320 px the tab strip scrolls inside
    the bar (300 px of tabs in 288) and the page stays 320.

**Checkpoint**: every block matches Schedule and Standings for the same week, and at 400 px the
page does not scroll sideways.

---

## Phase 7: User Story 5 - Clear states when there is nothing normal to show (Priority: P5)

**Goal**: loading, error, no season and no games states, plus the development tools, with today's
behavior.

**Independent Test**: block the hub request and open HQ; open HQ with no season; finish the regular
season and open HQ. Each shows its state and the right action.

- [x] T053 [US5] Write the state tests first in `packages/frontend/src/routes/dashboard.test.tsx`
      (FR-019 to FR-023, US5 AS-1 to AS-4):
  - before the hub responds, the layout placeholder shows;
  - the hub answering 500 shows "Couldn't load your HQ. Check that the server is running." Pressing
    "Try again" sends a second hub request, and the content shows;
  - `season: null` shows "No active season". Pressing "Start season" sends the same two requests
    as `040802b`'s dashboard, `POST /api/schedule/season` and then `POST /api/schedule/generate`,
    with the same bodies, and then reloads the hub;
  - `noGames` shows "No games left this season", the final record and a "Schedule" link;
  - "Change Team" and "Reset Season" show in the error, no season and content states. Reset Season
    asks `window.confirm` with today's text and sends `POST /api/schedule/reset-season` only after
    confirmation.

- [x] T054 [P] [US5] Create
      `packages/frontend/src/components/hq/hqPage/components/hqSkeleton/hqSkeleton.tsx`: a
      placeholder of the three columns, built from `animate-pulse` blocks with the same column
      wrappers and order classes as the content. The UI kit has no Skeleton component.

- [x] T055 [P] [US5] Create `packages/frontend/src/components/hq/hqPage/components/hqError/hqError.tsx`:
      the error copy and a "Try again" button that calls `reload()`.

- [x] T056 [P] [US5] Create
      `packages/frontend/src/components/hq/hqPage/components/hqNoSeason/hqNoSeason.tsx`:
      "No active season" and "Start season". Port the start-season requests from `040802b`'s
      `routes/dashboard.tsx` (around lines 245 to 285) without changing them, then call `reload()`
      instead of re-running the old chain.

- [x] T057 [P] [US5] Create
      `packages/frontend/src/components/hq/hqPage/components/hqDevTools/hqDevTools.tsx`: the
      "Development Tools" section with "Change Team" and "Reset Season", ported from `040802b`'s
      `routes/dashboard.tsx` with today's behavior:
  - Change Team navigates to `/franchise` with `search: { change: true }`;
  - Reset Season keeps the confirmation, the request, the alerts and `window.location.reload()`;
  - it sits visually apart from the career content (FR-023).

- [x] T058 [P] [US5] Create
      `packages/frontend/src/components/hq/weekGameCard/components/noGamesView/noGamesView.tsx` and
      wire the `noGames` state into `weekGameCard.tsx`. Add the `noGames` case to
      `weekGameCard.test.tsx` first.

- [x] T059 [US5] Give `hqPage.tsx` its state switch, from `contracts/career-ui.md`'s table:
  - `loading` shows `HqSkeleton`;
  - `error` shows `HqError`;
  - a snapshot with `season: null` shows `HqNoSeason`;
  - otherwise the content shows;
  - `HqDevTools` renders in every state except loading. The route already handles the no-team
    state;
  - T053 passes.

  Done: T053's 10 cases and T058's card case failed first, then pass. They sit in
  `routes/dashboardStates.test.tsx`, because `dashboard.test.tsx` was at 280 lines and tests stop
  at 300. The start-season and reset requests moved out of the components, unchanged, into
  `hqNoSeason/startSeason.ts` and `hqDevTools/resetSeason.ts`. Start season is disabled while it
  runs.

- [x] T060 [US5] Run quickstart step 8 (all five parts) in the running app, and record the evidence
      here.

  Partial, 2026-10-08 (overrides in the checking browser only, never on the server):
  - 8.1 error: the hub answered 500 → "Couldn't load your HQ. Check that the server is running.",
    Try again and the development tools; the bar kept only its tabs. With the hub open again, Try
    again loaded HQ in game day.
  - 8.3 no season: the hub's response rewritten to `season: null` → "No active season", Start
    season and the development tools; the bar kept the team and the tabs, no week line. Start
    season not pressed.
  - 8.4 no team: a new account opening `/dashboard` landed on `/franchise`.
  - 8.5 development tools: Change Team and Reset Season sit in their own box under the content
    (screenshot at 1440 px). Neither pressed: both change the shared season and account.
  - 8.2 no games: after `update games set status = 'completed'` (256 rows) HQ showed "No games
    left this season", 2-0-0 and a Schedule link to `/schedule`; the bar read "Week 18 · 2026
    Regular Season" (the last games sit in week 17). The record stays 2-0-0 because the SQL marks
    games final without playing them.

**Checkpoint**: every page state of `contracts/career-ui.md` is reachable, and the old dashboard's
behavior is back.

---

## Phase 8: Visual pass against the approved design (gated)

**Purpose**: research R13. The spec's Clarifications put this before the pull request.

- [x] T061 ⚠️ **User action**: share the link to the approved Claude Design output for HQ and the
      career bar, desktop and mobile, and record it under this task in
      `specs/009-career-hub/tasks.md`. This phase and the pull request wait for it.
  - Shared by the user on 2026-10-08:
    https://claude.ai/design/p/945bf76b-ae80-49a4-b4bf-d69c2558c777, project "Endzone Simulator
    Career Mode", last changed 2026-10-06.
  - `Career Mode Phase 1.dc.html` is the canvas: 1a game day, 1b game in progress, 1c week played,
    1d week summary dialog, 1e bye week, 1f end of the regular season, 1g loading, 1h API error and
    1i no season at 1440 px; 1j game day, 1k week summary and 1l loading at 400 px.
  - `Career HQ.dc.html` is the same screens as one component with a Tweaks panel.
  - The designer's notes: the team mark is the abbreviation in the team's colors (`logoUrl` not
    wired), names, scores and standings are made up, light mode is not designed, and Front Office
    and Market are disabled "SOON" tabs.

- [x] T062 Run quickstart step 11:
  - screenshot HQ at 1440 px and 400 px in each card state (`gameDay`, `inProgress`, `weekDone`
    with a result, `weekDone` with a bye, `noGames`) and the page states, next to the design;
  - list every difference here as intended (with the reason) or fixed;
  - fixes touch only the styling in `packages/frontend/src/components/hq/`,
    `packages/frontend/src/components/career/` and `packages/frontend/src/components/team/teamMark/`;
  - a difference in content or behavior is a spec amendment for the user to decide, not a fix.
  - Decisions by the user on 2026-10-08, recorded in the spec's Clarifications: Oswald and Barlow
    across the app, which also touches `index.html`, `tailwind.config.ts` and `styles/globals.css`
    (`fbd1b45`); the app's color tokens in both themes; four content amendments adopted, also
    in FR-008, FR-009, FR-013 and `contracts/career-ui.md`; FR-005 stands. The card and the
    calendar share `lib/career/gameDateLabel.ts`.
  - Fixed in `36a707d`, read against the design's code and screens: the team mark (border in the
    secondary color, display type, a small size for list rows); the block header (display title,
    link with an arrow, a short note on the right); the career bar (display name, team-color
    tint, underlined tabs); the team card; the roster pulse (Team OVR, Players, position chips,
    payroll bar); the division table (rank, name, "You", colored differential); around the league
    (away above home, marks, no score while scheduled, live dot, the user's game highlighted);
    recent results and the calendar (Wk, vs / @, mark, opponent, en dash score, "Full schedule");
    the week's game card (header with date and badge, away at home, starters bar, result line, up
    next, display buttons); the error and no season states.
  - Screenshots, 2026-10-08, with the user's stack running from this worktree, in a headless
    `playwright-cli` session signed in as a local test account (`claude.red9@example.test`, made
    with the local Supabase admin API after T066's reset removed `claude_red9`). Game day is the
    real week 1 (GB vs TB); the other states serve a snapshot derived from the real one through
    the browser's `route`, so the database stays as it was; loading holds the request open; error
    answers 500. Each at 1440 px and 400 px, dark, plus week played in light: 1a game day, 1b in
    progress, 1c week played, 1e bye, 1f season over, 1g/1l loading, 1h error, 1i no season. Files
    kept outside the repository (session scratchpad, `red9shots/`). At 400 px no state scrolls
    sideways (`scrollWidth` 400 in all of them).
  - Fixed after the screenshots (`6b34e0e`): the active tab had no underline (TanStack's
    `activeProps` lost to the base classes, now `data-status`); the team tint did not show in dark
    mode (now `color-mix` with a per-theme `--team-tint`); columns now `1fr 2.4fr 1.15fr` as in the
    design; the starters bar as two halves from the center; "Final" under the score; in the bar,
    a placeholder of the team while HQ loads (1g) and the tabs on the right without a team; "Live",
    live games, the error icon and "over the cap" readable in dark mode; on narrow screens a
    smaller team name and score, so "Buccaneers" fits beside a final score; the calendar's empty
    tabs say "No games left on your schedule." and "No games played yet".
  - Policy from the user (2026-10-08): what the design shows inside the spec is built as the
    design shows it; what goes beyond the spec is grouped in `design-backlog.md` for future
    issues; doubts go to the user.
  - Intended differences (decided):
    - Colors: the app's tokens, light and dark (user decision).
    - Front Office and Market tabs: not shown (FR-005, user decision).
    - Loading keeps the placeholder of the three columns under the bar (FR-019).
    - Development tools under the content (FR-023).
  - Beyond the spec, in `design-backlog.md`: kickoff times, live clock, score in progress,
    divisional tag and stadium under the matchup (proposed issue A); app header, navigation and
    palette (proposed issue B); week summary (RED-10); calendar byes (RED-37).
  - Validated with the user the same day: the error state keeps the career bar (FR-001); with no
    season the bar reads "2026 Season · Not started", as in the design. Proposed issues A and B of
    `design-backlog.md` became RED-42 and RED-43.
  - Found while building the comparison page (2026-10-09) and adopted by the user: at the end of
    the regular season the bar reads "2026 Regular Season · Complete · 10-7-0", and Around the
    league shows "—" in its header for a week with no games, as the design's 1f does.

---

## Phase 9: Polish and removal

- [x] T063 Remove the old dashboard (FR-025, research R14):
  - first, `rtk proxy grep -rn` shows that only the deleted files import these modules;
  - delete `packages/frontend/src/components/dashboard/` (all five files),
    `packages/frontend/src/hooks/useSalaryCap/`,
    `packages/frontend/src/components/onboarding/contextualTooltip.tsx` and
    `packages/frontend/src/components/onboarding/__tests__/contextualTooltip.test.tsx`;
  - drop their entries from `eslint-legacy-debt.json`, and also the `routes/dashboard.tsx` entry
    if the rewritten file no longer breaks that rule;
  - leave `packages/frontend/src/lib/tutorial/tutorialContent.ts` alone;
  - run quickstart step 10, and record the output here.

  Done: no file outside the deleted ones imported them. The rewritten `routes/dashboard.tsx`
  passes `strict-boolean-expressions`, so its entry went too. Step 10 printed `removed` twice and
  the grep matched nothing (exit 1). Frontend: 874 tests pass, typecheck clean.

- [x] T064 Check the style limits on every file this feature adds or changes, with `wc -l`:
      components at or under 200 lines, services 150 and hooks 100; camelCase names; no `index` or
      barrel; types in `types.ts`. Read the diff for comments that narrate the change or cite
      tasks, and for any hunk that maps to no task.

  Done: every added file and folder is camelCase, with no `index` or barrel, and every hunk maps to
  a task. Over a limit:
  - `scheduleController.ts` (1,794) and its test (1,200) were far over before RED-9, which only
    edits two functions there;
  - the test fixture `__tests__/mocks/hubSnapshot.ts` is 197 lines, mostly the 32-team table.

  Twelve docblocks that only restated what the code does were removed; the comments left explain
  a why.

- [x] T065 Run quickstart step 1 at the tip: `yarn test`, `yarn typecheck`,
      `(cd packages/frontend && npx tsc --noEmit -p .)`, `yarn lint`, `yarn prettier --check .` and
      `yarn lint:arch`. Compare the results with T001, and record them here.

  Done at `00ae973`, each workspace run on its own:
  - backend 1,426 passed and 3 skipped, 1 failed (T001: 1,361 and 5 skipped). The failure is
    `backgroundPlayCalling.integration.test.ts` "keeps QB sneaks for short yardage": a `qb_sneak`
    row at 10 to go, on an offside replay. It is a flake older than RED-9: run alone 30 times it
    failed once on main (`a84c173`) and once on this branch. RED-9 changes no engine rule. Not
    fixed here; proposed as a follow-up.
  - frontend 874 passed (T001: 813), shared 39 passed (T001: 35).
  - `yarn typecheck`, frontend `npx tsc --noEmit -p .`, `yarn lint`, `yarn prettier --check .` and
    `yarn lint:arch` (979 modules, no violation) pass, as at T001.

- [x] T066 Run quickstart step 12: `yarn db:reset`. Then ask the user to restart their backend.

  Done 2026-10-08 from `.worktrees/red-9`: all 5 migrations applied, then the seed (5 seasons, 160
  team stats rows, 256 games in the current season). It also removed the local accounts made for
  the checks (the user's and `claude_red9`).

- [x] T067 Ask the user whether to create the four follow-up Linear issues listed in
      `specs/009-career-hub/plan.md` (Follow-up issues):
      true resume (R12), schedule byes (R5), the Standings PCT with ties (R6) and the WR3 starter
      (R7). Create them only once the user approves.

  Done: the user approved on 2026-10-08, and a fifth was added for the flake T065 found. All are
  in the backlog, related to RED-9: RED-36 true resume, RED-37 schedule byes, RED-38 the Standings
  PCT with ties, RED-39 the WR3 starter, RED-40 the QB sneak test flake. Later the same day,
  RED-41: the sign-up screen breaks right after creating an account (a hook after an early return
  in `routes/signup.tsx`), found while signing in for the browser checks; RED-38 also gained the
  .000 printed for a perfect record.

- [x] T068 Once the user approves, open the pull request titled
      `RED-9: Barra da carreira e Central (HQ)`, with the quickstart evidence and the T062
      difference list in its body.
  - Approved by the user on 2026-10-08 and opened as #9, rebased on `origin/main` after #8.

---

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)** comes first.
- **Foundational (Phase 2)** depends on Setup and blocks every story.
- **US1 (Phase 3)** depends on Foundational.
- **US2 (Phase 4)** depends on Foundational only. It can run alongside US1, but both edit
  `__root.tsx` (T020 and T034), so T034 goes after T020.
- **US3 (Phase 5)**: the server half (T036, T037) and the flow (T038 to T041) depend only on
  Foundational. The HQ half (T042, T043) depends on US1's card and page (T025, T027).
- **US4 (Phase 6)**: the blocks (T045 to T050) depend only on Foundational and T022. Their
  placement (T051) depends on T027.
- **US5 (Phase 7)** depends on US1's page (T027, T028).
- **Visual pass (Phase 8)** depends on all stories and on T061.
- **Polish (Phase 9)**: T063 can run any time after T028. T065 to T068 come last.

### Within the foundational phase

- T002, T003, T005, T009, T010, T011, T016, T017, T018 and T021 can start together.
- T004 follows T003; T006 follows T005; T008 follows T003 and T007.
- T012 follows T005 and T007 to T011; T013 follows T012; T014 and then T015 follow T013.
- T019 follows T017 and T018; T020 follows T019.

### Within each story

- Every test task comes before its implementation task and fails first.
- The card (T025) comes before the page (T027), and the page before the route (T028).

### Story independence

- US2's bar reads only the snapshot and the route, so it can be shown without US1.
- US4's blocks render from a snapshot fixture, so they can be built before US1 is placed.
- US5 is a separate state switch on the same page.
- The one coupling is `/dashboard` itself: after T028 it has no Start season and no development
  tools until US5 lands. Do not push the branch for review before US5.

---

## Parallel examples

### Foundational

```text
Task: "T002 Create packages/shared/src/types/hub.ts"
Task: "T003 Shared divisionOrder comparator and test"
Task: "T005 findCurrentWeek and test"
Task: "T009 lineupStrength and the starterSelector type change"
Task: "T010 summarizeRoster and test"
Task: "T011 buildWeekCard and test"
Task: "T017 hubApi service and test"
Task: "T021 TeamMark component and test"
```

### User Story 3

```text
Task: "T036 advanceWeekByNumber integration test"   # backend
Task: "T038 advance flow tests"                     # frontend, in parallel
```

### User Story 4

```text
Task: "T045 teamCard"
Task: "T046 rosterPulse"
Task: "T047 aroundTheLeague"
Task: "T048 recentResults"
Task: "T049 divisionTable"
Task: "T050 teamCalendar"
```

---

## Implementation strategy

### MVP first

1. Phase 1, then Phase 2, with the `/api/hub` checkpoint.
2. Phase 3 (US1): HQ with the week's game card, Play and Resume.
3. Stop and validate with T029, and show the user the screenshot.

### Incremental delivery

1. Add US2: the bar connects the four screens.
2. Add US3: advance by week, including the bye.
3. Add US4: the context blocks and the mobile order.
4. Add US5: the page states and the development tools. `/dashboard` is whole again.
5. Phase 8 once the design link arrives, then Phase 9 and the pull request.

### Commits

- Commit after each task or small group, with messages like `feat(hub): …`,
  `feat(hq): …` or `test(hub): …`.
- The Husky hooks run the tests. Never bypass them with `--no-verify`.

---

## Notes

- Research R5: today's schedule has no bye in a week with other games. Bye coverage comes from the
  test fixtures and from quickstart step 6's SQL on the local database.
- Research R12: Resume restarts the game from kickoff, as the live game does today. Do not change
  `packages/frontend/src/lib/gamePlay/engineActions.ts`.
- Research R6: HQ's PCT counts a tie as half a win, and the Standings screen counts it as zero. Do
  not fix the Standings screen in RED-9.
- `seasons.current_week` is stale by design (research R2). Nothing in the hub reads it.
