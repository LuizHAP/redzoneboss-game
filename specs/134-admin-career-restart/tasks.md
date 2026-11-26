---
description: 'Task list for RED-134: admin restarts their career from zero, also on the live site'
---

# Tasks: Admin Restarts Their Career From Zero, Also on the Live Site

**Input**: Design documents from `specs/134-admin-career-restart/`

**Prerequisites**: plan.md, spec.md (owner decisions in "Clarifications"), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before its code, except the tasks marked "passes at once": they cover a refusal that the story that built the action had to ship; the revert check in quickstart.md section 2 proves them by removing what they cover.

**Organization**: grouped by user story. Paths are from the repository root; `L/` stands for `packages/league/src/`, `W/` for `packages/website/` and `G/` for `packages/website/game/`. League tests run with `yarn workspace @endzone/league run test <path>`, website tests with `yarn workspace @endzone/website run test <path>`. Add no comment that narrates a task or cites an FR or task ID (the owner's rule); a comment is only for a non-obvious why. Never run the site's dev server. Do not touch (the index-only migration of R11 is the one exception) `supabase/migrations`, `packages/database`, `packages/shared`, `L/services/season/resetSeason.ts`, `L/services/career/endCareer.ts`, `L/services/career/chooseCareerTeam.ts`, `G/lib/franchise.tsx`, `G/server/actions/season/createSeason.ts` or `G/server/actions/season/generatePlayoffs.ts`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline and the design source, checked before code

- [x] T001 Run `yarn workspace @endzone/league run test src/services/career`, `yarn workspace @endzone/website run test game/server/actions game/components/hq game/screens/franchiseScreen game/screens/dashboardScreen app/play/franchise lib/analytics` and `yarn typecheck` for a green baseline; `git status` shows only `specs/134-admin-career-restart/` (and files that were untracked before this work) (no separate baseline run before the code; `git status` was clean at the start and the full suites at the end cover it)
- [x] T002 [P] Read the boards (AdminToolsCentral, RestartDialog, RestartConfirm, RestartConfirmPhone, RestartAfter) on the canvas "Redzone Boss Admin", page "Carreira", version 70, against `contracts/adminToolsUi.md` and `contracts/franchiseRestartedUrl.md`; note any difference at the end of `specs/134-admin-career-restart/research.md` under a new heading R10. If a board no longer matches what the contracts say, stop and ask the owner
- [ ] T003 [P] (needs the running site) Find the port the running site serves (`lsof -iTCP -sTCP:LISTEN`, `lsof -a -p <pid> -d cwd`); if it does not serve `.worktrees/red-134`, tell the owner before the browser tasks (never start a server). With it serving this worktree, take the "before" screenshots of the Central's bottom panel at 1440 px and 390 px (NOT DONE: browser task, left for the owner's session)

**Checkpoint**: baseline green, design source and server known

---

## Phase 2: Foundational

**Purpose**: the types, fixtures, address, provider prop and catalog entry every story uses

**CRITICAL**: no story starts before this phase is done.

- [x] T004 [P] Add `DeletedCareers` (`careersDeleted`, `active: { careerId, teamId, year, week } | null`) as in `data-model.md` to `L/services/career/types.ts`
- [x] T005 [P] Create `L/testing/countRowsForTest.ts`: `countRowsForTest(db)` returns `Record<tableName, number>` for every table of the `public` schema (read the names from `information_schema.tables`), used to compare before and after
- [x] T006 Create `L/testing/careerWithEverythingForTest.ts`: for a user it starts a career with `startCareer`, completes some games with `plays`, `team_game_stats`, `player_stats`, a `live_games` and a `decided_plays` row, and writes at least one row in every other table of `data-model.md` (`career_game_points`, `career_job_standings`, `career_season_goals`, a `career_dismissals` row with a `career_job_offers` row, `career_press_questions` beyond the first, `career_trades` with `career_trade_players`, a `drafts` row with `draft_prospects` and `draft_picks`, `offseason_player_changes`, `league_news`, a rookie `players` row with `player_attributes` and a `player_stats` row), then adds an earlier `ended` career of the same user with its own season and points; it returns the ids of both careers (depends on T004)
- [x] T007 [P] Add `franchiseRestarted: \`${ENTRY}/franchise?restarted=true\``to`G/navigation/gamePaths.ts`, with a case in its existing test file if one covers the other franchise addresses
- [x] T008 [P] Add the `admin_career_restarted` entry (`tool`, `career_id`, `team_id`, `careers_deleted`, `from_year`, `from_week`) to `W/lib/analytics/eventProperties.ts` and its catalog entry (`source: 'server'`, description, `offDashboard` with the fast-forward's reason) to `W/lib/analytics/eventCatalog.ts`, as in `contracts/adminCareerRestartedEvent.md`; run `yarn workspace @endzone/website run test lib/analytics` (`catalogCoverage.test.ts` stays green)
- [x] T009 [P] Add the `username` prop to `DevelopmentToolsProvider` and the reader `useAdminTools(): { isAdmin, username }` in `G/lib/developmentToolsProvider.tsx` (leave `useDevelopmentToolsEnabled` as it is); pass `username ?? ''` from `G/components/gameShell/gameShell.tsx`; update every render of the provider in tests (`G/screens/dashboardScreen/dashboardScreenStates.test.tsx`, `G/components/schedule/scheduleView/scheduleView.test.tsx`, `G/components/schedule/playoffBracket/playoffBracket.test.tsx`) to pass a `username`; add a provider test file `G/lib/developmentToolsProvider.test.tsx`: `useAdminTools` returns the admin flag and username, `useDevelopmentToolsEnabled` is false for a non-admin and, with `NODE_ENV` production, false for an admin

**Checkpoint**: foundation ready

---

## Phase 3: User Story 1 - Restart my career from zero (Priority: P1) MVP

**Goal**: an admin's restart deletes every career of theirs and lands them on team selection, from a Server Action that works in production (FR-001, FR-004, FR-005, FR-006, FR-007, FR-008, FR-010, FR-011, FR-012, FR-015, FR-018).

**Independent Test**: with an admin that has a played career and an earlier ended one, call `restartCareer()` on the PGlite database in production mode: the admin has no career row, every table of `data-model.md` has no row of theirs, another player's career and the shared league are unchanged by count and by row, `/play` sends them to team selection, and the event was sent once.

### Tests for User Story 1 (write first, see them fail)

- [x] T010 [P] [US1] Write `L/services/career/deleteCareers.test.ts` with `careerWithEverythingForTest`: (a) after the delete every table of `data-model.md` has no row selected by the user's active or ended career, checked per table by count; (b) `countRowsForTest` before and after differs only by the rows of those careers: the other player's career (built with the same fixture), the shared base season, its games, the league's players, `teams`, `stadiums`, `league_rules`, `users`, `admins`, `user_settings`, `game_invites` are equal by count and, for the shared and other-player rows, by full row; (c) the return value is `careersDeleted: 2` with the active career's id, team, year and week; (d) a user with no career returns `careersDeleted: 0, active: null` and no table changes; (e) with `game_settings.current_season_id` set to the career's season the call rejects and every table count is as before (rollback); (f) the drift guard: the child tables of `careers`, `seasons`, `games`, `players`, `drafts`, `career_dismissals` and `career_trades` read from `pg_constraint` are all in the 25-table list of `data-model.md` or are `game_settings`
- [x] T011 [P] [US1] Write `G/server/actions/me/restartCareer.test.ts` (use `twoPlayersForTest`, `makeAdminForTest`, `signInForTest`, `vi.stubEnv('NODE_ENV', 'production')`): the admin's `restartCareer()` answers `{ ok: true, data: null }` in production, the admin has no `careers` row left, the other player's career, roster and ranking points are equal by row, `readActiveCareer` is `null`, a second call answers `not_allowed`; `serverEventsForTest('admin_career_restarted')` has one event with `tool: 'restart'`, the deleted career's id and team, `careers_deleted`, `from_year`, `from_week`, from an admin person
- [x] T012 [P] [US1] Add cases to `W/app/play/franchise/page.test.tsx`: `restarted: 'true'` for an admin without a team passes `careerDeleted: true` to `FranchiseScreen`; the same address for a non-admin passes `false`; no query passes `false`; an admin with a team and `restarted=true` is redirected to the Central
- [x] T013 [P] [US1] Add cases to `G/screens/franchiseScreen/franchiseScreen.test.tsx`: with `careerDeleted` the status line "Your career was deleted. Choose a team to start again." shows with `role="status"`; without it, no such line; update the existing renders for the new required prop

### Implementation for User Story 1

- [x] T014 [P] [US1] Create `L/services/career/careerDeletion/types.ts` (the `CareerScope` type: `careerIds`, `seasonIds`) and `L/services/career/careerDeletion/readCareerScope.ts`: select the user's careers `for update`, their seasons, and the active career's team and season position as `DeletedCareers['active']`
- [x] T015 [P] [US1] Create `L/services/career/careerDeletion/deleteLiveAndPlayRows.ts`, `deleteSeasonRows.ts` and `deleteGames.ts` (first one file, `deleteGameRows.ts`): `decided_plays`, `live_games`, `plays`, `team_game_stats`, then `team_stats`, `league_news`, `player_stats` (by season, or by the career's rookie players), then `games`, with sub-selects on the season ids (never id lists of games)
- [x] T016 [P] [US1] Create `L/services/career/careerDeletion/deleteJobAndPressRows.ts`: `career_game_points`, `career_job_standings`, `career_season_goals`, `career_job_offers` (by dismissal), `career_dismissals`, `career_press_questions`
- [x] T017 [P] [US1] Create `L/services/career/careerDeletion/deleteTradeAndDraftRows.ts`: `career_trade_players`, `career_trades`, `draft_picks`, `draft_prospects`, `drafts`, `offseason_player_changes`
- [x] T018 [P] [US1] Create `L/services/career/careerDeletion/deletePlayerRows.ts`: `career_players`, `player_attributes` and `players` of the careers' rookies
- [x] T019 [US1] Create `L/services/career/deleteCareers.ts`: `deleteCareers(db, userId)` runs `readCareerScope` and the four step files in the order of `data-model.md` inside one `db.transaction`, then `seasons` and `careers`; returns `DeletedCareers`; returns at once for a user with no career (depends on T014 to T018; T010 passes)
- [x] T020 [US1] Create `G/server/actions/me/deleteOwnCareers.ts` (plain module, not `'use server'`): `deleteOwnCareers(player, tool)` throws `ActionRefusal('not_allowed', 'Only an admin can delete their career')` for a non-admin and `ActionRefusal('not_allowed', 'There is no career to restart')` without a career, calls `deleteCareers(getDatabase(), player.userId)`, then `captureServerEvent(player, 'admin_career_restarted', {...})` with the properties of `contracts/adminCareerRestartedEvent.md`; returns `null`
- [x] T021 [US1] Create `G/server/actions/me/restartCareer.ts` as in `contracts/careerActions.md`: `playerAction(z.undefined(), player => deleteOwnCareers(player, 'restart'), { name: 'restartCareer', allowDismissed: true })`, exported `restartCareer()` (depends on T019, T020; T011 passes)
- [x] T022 [US1] Make `W/app/play/franchise/page.tsx` read `restarted` and pass `careerDeleted={restarted === 'true' && player.admin}` to `FranchiseScreen`; add the required `careerDeleted` prop and the line (an `Alert variant="success" role="status"` above the heading, the board's text) to `G/screens/franchiseScreen/franchiseScreen.tsx`, keeping it within 200 lines (move the line into `G/screens/franchiseScreen/components/careerDeletedNotice/careerDeletedNotice.tsx` if needed) (depends on T007; T012 and T013 pass)

**Checkpoint**: restarting from the action works end to end on the database and lands on the franchise page with the line

---

## Phase 4: User Story 2 - A confirmation that makes a mistake hard (Priority: P1)

**Goal**: the Central's admin panel shows the tools on the board and every tool asks for the admin's username before it runs (FR-002, FR-003, FR-013, FR-014). This phase builds the panel with the Restart card; US4 adds the other two cards to the same list.

**Independent Test**: render the panel for an admin with `NODE_ENV` production: the Restart card is there; opening it shows the dialog; the confirm button is disabled until the typed text equals the username; Cancel and Escape call nothing; a double click runs the action once; a failure shows its message and keeps the dialog.

### Tests for User Story 2 (write first, see them fail)

- [x] T023 [P] [US2] Write `G/components/hq/hqPage/components/hqAdminTools/components/typedConfirmDialog/typedConfirmDialog.test.tsx`: the confirm button is disabled when empty, partly typed or different in case; enabled with the username and surrounding spaces; busy state ("Deleting...") and a second click does not call `run` again; Cancel, the close button and Escape call `onOpenChange(false)` and never `run`; `{ ok: false, message }` keeps the dialog open with the message in an alert; `{ ok: false }` without a message shows "Something went wrong. Try again."; `{ ok: true }` calls `onDone`; the lists "Deleted for good" and "Stays" and the "cannot be undone" text show
- [x] T024 [P] [US2] Write `G/components/hq/hqPage/components/hqAdminTools/hqAdminTools.test.tsx` (mock `@game/server/actions/me/restartCareer` and `next/navigation`): nothing renders for a non-admin; for an admin with `NODE_ENV` production the section "Admin tools" and the Restart from zero button render, with no "Local only" text; clicking opens the dialog of the Restart tool; confirming with the username calls `restartCareer` once and `router.push('/play/franchise?restarted=true')`

### Implementation for User Story 2

- [x] T025 [P] [US2] Create `G/components/hq/hqPage/components/hqAdminTools/types.ts` (`AdminToolId`, `AdminTool` as in `data-model.md`) and `adminTools.ts` with the Restart entry and its copy from `contracts/adminToolsUi.md` (the shared "Deleted for good" and "Stays" lists as constants)
- [x] T026 [P] [US2] Create `components/typedConfirmDialog/typedConfirmDialog.tsx` and `types.ts` in the same folder, with the game's `Dialog`, `Input`, `Label`, `Button` and `Alert`, following `contracts/adminToolsUi.md` and the layout of the boards (stacked buttons under 640 px, 44 px controls, green field border when the text matches) (T023 passes)
- [x] T027 [P] [US2] Create `components/adminToolCard/adminToolCard.tsx` in the same folder: a card with the tool's button (variant by `AdminTool.variant`), its hint and no tag, per the board
- [x] T028 [US2] Create `hooks/useAdminTool.ts` in the same folder: for a tool id returns the `run` function (Restart: `restartCareer()`) and `onDone` (`router.push(gamePaths.franchiseRestarted)`) (depends on T021)
- [x] T029 [US2] Create `hqAdminTools.tsx` in the same folder: reads `useAdminTools()`, renders nothing for a non-admin, otherwise the section of the board (heading "Admin tools", the note, the card grid) and one `TypedConfirmDialog` for the open tool; replace `HqDevTools` in `G/components/hq/hqPage/hqPage.tsx`; delete `G/components/hq/hqPage/components/hqDevTools/` (both files) (depends on T025 to T028; T024 passes)
- [x] T030 [US2] Rewrite the "development tools" block of `G/screens/dashboardScreen/dashboardScreenStates.test.tsx`: remove the cases of the old `confirm()` flow and of "shows none of them in production" for Change Team and Reset Season, keep the cases for Start season (a non-admin sees none, production shows none), and add: a non-admin sees no "Admin tools" section; an admin sees the Restart button in production

**Checkpoint**: the owner can open the dialog on the Central and restart; US1 and US2 together are the MVP

---

## Phase 5: User Story 3 - Only admins, only their own career (Priority: P1)

**Goal**: the actions refuse everyone who may not use them and act only on the session's account (FR-008, FR-009).

**Independent Test**: call each action as a non-admin with a career, as a visitor, as an admin with no career and as an admin whose career is fast-forwarding: each is refused and every row stays; with two admins, restarting one leaves the other's career whole.

### Tests for User Story 3 (passes at once: the guards came with T020 and `playerAction`; the revert check proves them)

- [x] T031 [P] [US3] Extend `G/server/actions/me/restartCareer.test.ts`: a non-admin with a career gets `not_allowed` and `countRowsForTest` is equal before and after (also in production); no session gives `not_signed_in` and equal counts; an admin without a career (restart once, then again, or an account that never chose a team) gets `not_allowed` "There is no career to restart"; an admin whose career has a held fast-forward mark (`takeMark` from `L/services/fastForward/fastForwardMark/fastForwardMark.ts`) gets `career_busy` and equal counts; an admin with a dismissed career (`dismissCareerForTest`) restarts successfully; two admins, each with a career: the signed-in one restarts and the other's career, season, roster and points are equal by row; no event is sent for any refusal
- [x] T032 [P] [US3] Extend `G/server/actions/season/developmentSeasonTools.test.ts` (it keeps the `createSeason` cases): `createSeason` and `generatePlayoffs` answer `not_allowed` in production for an admin with rows unchanged, and the non-admin refusals stay; remove the `resetSeason` cases (they move to T038)

**Checkpoint**: the refusals are proven in code; the quickstart revert check removes each guard

---

## Phase 6: User Story 4 - Change Team and Reset Season leave nothing out of step (Priority: P1)

**Goal**: Change Team and Reset Season work on the live site and leave no half-reset career; the shared-league tools stay development-only (FR-001, FR-003, FR-015, FR-016, FR-017, FR-020).

**Independent Test**: with an admin career that has played games, trades, press answers and points, run Reset Season in production mode: the admin has exactly one career, active, with the same team, week 1, a copied roster, the first press question open and none of the old rows. Run Change Team: no career, team selection.

### Tests for User Story 4 (write first, see them fail)

- [x] T033 [P] [US4] Write `L/services/career/restartCareerWithTeam.test.ts` with `careerWithEverythingForTest`: after the call the user has exactly one career, `active`, with the given team; its season is `regular`, week 1, with the base schedule's game count and no completed game; `career_players` has one row per league player; one open `career_press_questions` row; no row of the old careers is left in any table of `data-model.md`; another player's career and the shared league are equal by row; an unknown team id rejects and every table count is as before (the old career whole)
- [x] T034 [P] [US4] Rewrite `G/server/actions/me/leaveTeam.test.ts`: in production an admin's `leaveTeam()` answers `{ ok: true, data: null }`, deletes every career of theirs (the `careers` rows are gone, not `ended`) and leaves the other player's career equal by row; `chooseTeam` afterwards starts a new career at week 1; the event has `tool: 'change_team'`; a non-admin, a visitor and an admin without a career are refused as in T031 with equal counts
- [x] T035 [P] [US4] Write `G/server/actions/season/resetSeason.test.ts`: in production an admin's `resetSeason()` answers `{ ok: true, data: { seasonId } }` where `seasonId` belongs to a new active career with the same team, in week 1; the old career's rows are gone (`countRowsForTest` for the user's tables), the admin has one `careers` row and none `ended`; the other player's career is equal by row; the event has `tool: 'reset_season'` and the same `team_id`; a non-admin, a visitor, a held fast-forward and an admin without a career are refused with equal counts; a dismissed admin career is reset
- [x] T036 [P] [US4] Add to `G/components/hq/hqPage/components/hqAdminTools/hqAdminTools.test.tsx`: for an admin in production and in development the three buttons Restart from zero, Change Team and Reset Season render with no "Local only"; Change Team confirms with the username, calls `leaveTeam` once and `router.push('/play/franchise?change=true')`; Reset Season calls `resetSeason` once, closes the dialog and calls `router.refresh`; each dialog has its own title and confirm label from `contracts/adminToolsUi.md`; a failed action keeps its dialog open; "Start season" is absent in production and present in development on a Central with no season

### Implementation for User Story 4

- [x] T037 [US4] Create `L/services/career/restartCareerWithTeam.ts`: `db.transaction(tx => deleteCareers(tx, userId) then startCareer(tx, userId, teamId))`, returning `{ deleted, career }` (depends on T019; T033 passes)
- [x] T038 [US4] Change `G/server/actions/me/leaveTeam.ts` to `playerAction(z.undefined(), player => deleteOwnCareers(player, 'change_team'), { name: 'leaveTeam', allowDismissed: true })`, dropping `endCareer` and `developmentToolsEnabled` from it (depends on T020; T034 passes)
- [x] T039 [US4] Change `G/server/actions/season/resetSeason.ts`: admin and career checks as `deleteOwnCareers`, then `restartCareerWithTeam(getDatabase(), player.userId, player.career.teamId)`, the event with `tool: 'reset_season'` after it, result `{ seasonId: career.seasonId }`, `allowDismissed: true`; it no longer imports the league's `resetSeason` or `developmentToolsEnabled` (depends on T037; T035 passes)
- [x] T040 [US4] Add the Change Team and Reset Season entries (button, variant, hint, dialog copy, confirm label) to `G/components/hq/hqPage/components/hqAdminTools/adminTools.ts` and their runs and `onDone` to `hooks/useAdminTool.ts` (Change Team: `leaveTeam()` then `router.push(gamePaths.franchiseChange)`; Reset Season: `resetSeason()` then close and `router.refresh()`) (depends on T038, T039; T036 passes)

**Checkpoint**: all three tools work in production; the shared-league tools still refuse there

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: the revert check, the full suites and the check in the browser

- [x] T041 [P] Measurement (constitution VI): confirm `admin_career_restarted` is typed in `W/lib/analytics/eventProperties.ts`, described with `offDashboard` in `W/lib/analytics/eventCatalog.ts`, sent only through `captureServerEvent` (the three action tests read it with `serverEventsForTest`), and that no feature or dashboard needs a change; `yarn workspace @endzone/website run test lib/analytics` green; `/finish-issue` will not need `/sync-dashboards`
- [x] T042 Revert check (constitution II): run the table of `quickstart.md` section 2 row by row (break the behaviour, see the named test fail, restore, see it pass); paste the failing test names into the pull request body. Done by a script that edits the source, runs the test path, restores and runs again. Every row below failed with the change and passed restored: skip a table (`deleteCareers.test.ts` "leaves no row of the admin..."); no user filter (same); active careers only (same); not one transaction ("rolls every row back when the delete fails midway"); start on another team and delete committed when start fails (`restartCareerWithTeam.test.ts` "keeps the old career whole..."); admin check dropped ("refuses a player who is not an admin..." in `restartCareer`, `leaveTeam` and `resetSeason` tests); action refuses in production (the three "in production" cases); no career not refused ("refuses an admin with no career"); event not sent, wrong tool in the event, reset season on another team; `generatePlayoffs` open in production (`developmentSeasonTools.test.ts` "are refused in production..."); panel shown to non-admin and hidden in production (`hqAdminTools.test.tsx`); confirm enabled on any text, double click runs twice, Cancel and Escape while busy, Cancel runs the action, failure closes the dialog (`typedConfirmDialog.test.tsx`, `hqAdminTools.test.tsx`); Restart goes elsewhere; the line shown to a non-admin (`page.test.tsx`) and never or always shown (`franchiseScreen.test.tsx`); provider without username or ignoring production (`developmentToolsProvider.test.tsx`); catalog entry removed (typecheck `TS2322` in `eventCatalog.ts`). Review fixes (research R12), each failing before the change and passing after: a fast-forward mark held at delete time (`deleteCareers.test.ts` "refuses with a busy error and deletes nothing": promise resolved instead of rejecting), the busy error answered as `career_busy` (`playerAction.test.ts`: reverted mapping gave `{ ok: false, error: 'failed' }`), `refreshes: false` on the three actions (`expect(refresh).not.toHaveBeenCalled()` in `restartCareer`, `leaveTeam` and `resetSeason` tests: called 1 times), Change Team landing on `?restarted=true` and no router refresh (`hqAdminTools.test.tsx`), a player with a team sent to the Central even with `?change=true` (`page.test.tsx`: promise resolved instead of rejecting), the empty username (`typedConfirmDialog.test.tsx` "never confirms an empty field..."), the 44px close area (`dialog.test.tsx`: class missing). The index migration and the file split are covered by the existing delete tests and the timing in R11. Not mutated: the account read from input (the actions take no input; the two-admins case and the no-user-filter row cover the isolation), `career_busy` and `not_signed_in` (answered by `playerAction`, whose own tests and `careerBusy.test.ts` cover them; the new tests assert the refusals with equal row counts)
- [x] T043 Run `yarn workspace @endzone/league run test`, `yarn workspace @endzone/website run test`, `yarn test`, `yarn typecheck`, `yarn lint` and `yarn prettier --check .` and fix what they report in the files this work touched; confirm no file passes its size limit (components 200 lines, services 150) and no comment narrates the change
- [ ] T044 (needs the running site and the owner's local account) Run `quickstart.md` section 3 in the Orca browser at 1440 px (dark) and 390 px (light) against the boards; record pass or fail per step with screenshots; time the Restart of a career with a played season against SC-002; if the site does not serve this worktree, stop and tell the owner (NOT DONE: browser task, left for the owner's session)
- [ ] T045 Write the validation packet for the pull request: AC to evidence matrix (each FR and AC, its test, the quickstart step, a screenshot where visual), the approved deviations from the boards (username, no tags, new hints, one dialog for three tools), the scope map (each changed file to its FR), and the open question of `research.md` R5 (Change Team now equals Restart) (NOT DONE: left for the orchestrator, after the browser check)
- [ ] T046 After the pull request is opened and pushed, run `yarn ci:local` on its head (the owner's gate, `CLAUDE.md`) (NOT DONE: after the pull request is pushed)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story (T006 after T004 and T005)
- **US1 (Phase 3)** after Phase 2; **US2 (Phase 4)** after T021 for its hook (the dialog and card, T023 to T027, can start after Phase 2); **US3 (Phase 5)** after US1; **US4 (Phase 6)** after US1 and US2 (it extends the tool list and reuses `deleteOwnCareers`)
- **Polish (Phase 7)** after the stories

### Within Each Story

- Tests first and failing; step files before `deleteCareers.ts`; league before the actions; actions before the panel
- The step files of T014 to T018 are in different files and can run in parallel; T019 joins them

### Parallel Opportunities

- T002 and T003; T004, T005, T007, T008, T009; T010 to T013; T014 to T018; T023 and T024; T025 to T027; T031 and T032; T033 to T036

## Implementation Strategy

### MVP first (US1 and US2)

1. Phases 1 and 2
2. US1: the delete, the action, the landing; stop and run T010 to T013
3. US2: the panel and dialog with the Restart card; stop and look at it in the browser at 1440 and 390 px with the owner (mid-build checkpoint: screenshots next to the boards)
4. US3 tests, then US4 (the other two tools), then Polish

## Notes

- Every test that covers a requirement must fail with the change reverted (quickstart.md section 2)
- Commit after each task or logical group, one pull request, titled `RED-134: <the Linear issue's title, verbatim>`
- The old league `resetSeason`, `chooseCareerTeam`, `endCareer`, stay as they are; no opportunistic cleanup. Exceptions made at review: `clearFranchise` and the `?change=true` page were removed (research R12)
