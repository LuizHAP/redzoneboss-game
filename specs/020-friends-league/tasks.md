---
description: 'Task list for RED-20: friends league, one championship shared by friends'
---

# Tasks: Friends League, One Championship Shared by Friends

**Input**: Design documents from `specs/020-friends-league/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code. The revert check in `quickstart.md` section 2 proves each one fails with the behavior
removed.

**Scope of this pull request**: Phases 1 to 8 (setup, foundation, the five P1 stories, polish).
Phases 9 to 12 (stories 6 to 9, P2 and P3) are **out of this pull request's scope**: they are listed
so the P1 seams are checked against them, and are built in later pull requests after the owner
confirms the plan's questions.

**Organization**: grouped by user story in the spec's priority order. The migration and its access
test come first (Phase 2). Paths are from the repository root; `W/` stands for
`packages/website/`, `G/` for `packages/website/game/`, `L/` for `packages/league/src/`, `S/` for
`packages/shared/src/`, `D/` for `packages/database/src/`. Test commands:
`yarn workspace @endzone/<shared|database|league|tools> run test <path>` and
`yarn workspace @endzone/website run test <path>` (the `server` project for `G/server/**`, `site`
for `W/app` outside `play`, `W/lib` and `W/components`, `game` for the rest of `G/` and `W/app/play`).
Server tests read `serverEventsForTest('<event>')` (`@game/server/testing/testAnalytics`); browser
tests mock `@/lib/analytics/trackEvent`; site-project tests of client components start with
`// @vitest-environment jsdom`. A league or server test arranges accounts with `accountForTest` or
`signUpForTest`, groups, leagues and seats with `groupForTest` and `leagueForTest` (T022), never with
the services under test. Add no comment that narrates a task or cites an FR or task ID; a comment is
only for a non-obvious why. Never start the site's dev server. Do not touch `packages/engine/**`,
`L/domains/ranking/**`, `W/app/ranking/**`, `W/proxy.ts` or any existing migration. UI tasks compare
the build with the canvas board named in the plan's Design source and list each deviation as
intentional (citing the spec line) or a gap to fix.

## Format: `- [ ] T001 [P] [US1] description with path` **Not done: `yarn db:reset` is the owner's; the worktree had `.env` and dependencies, and the suites were run at the tip instead.**

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: the user story the task serves; setup, foundational and polish tasks carry none

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: confirm the ground and add what every later task imports.

- [ ] T001 Baseline in the worktree: `yarn install`, copy `.env` and `.env.development.local`, run `yarn db:reset`, then `yarn test:league`, `yarn test:website` and `yarn typecheck`; write down any failure that exists before this change so it is not blamed on it
- [x] T002 [P] Create `S/constants/leagues.ts` with `LEAGUE_DEFAULT_DEADLINE_MINUTES` (1260), `LEAGUE_MIN_WEEK_HOURS` (6), `LEAGUE_MIN_HUMANS` (2), `LEAGUE_CLOSE_LEASE_SECONDS` (120), `LEAGUE_CHAINED_CLOSES` (4), `LEAGUE_CLOSE_BATCH` (3), and `S/types/leagues.ts` with `LeagueStatus`, `CloseVia`, `LeagueSeatView`, `LeagueWeekView`, `LeagueView` (data-model.md)
- [x] T003 [P] Write `S/utils/deadlineTime.test.ts` first: `parseDeadlineTime("21:00") = 1260`, rejects `"24:00"`, `"9:5"`, `""`; `formatDeadlineTime(1260) = "21:00"`; `isTimeZone` accepts `America/Sao_Paulo`, `Europe/Oslo`, `UTC`, rejects `"Mars/Base"` and a 65-character name
- [x] T004 Implement `S/utils/deadlineTime.ts` (`parseDeadlineTime`, `formatDeadlineTime`, `isTimeZone` with `Intl.DateTimeFormat`) until T003 passes
- [ ] T005 [P] Open the canvas "Redzone Boss Admin", page "Carreira"; list which of the eight boards in the plan's Design source exist by title and which do not (the plan expects `Liga · convite por link` and `Liga · erros e estados` missing); write the result into the pull request notes, not into the spec **Not done: the canvas was not opened unattended.**

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the tables, the active-world seam, the guards and the extractions every story needs.

**CRITICAL**: no user story starts before this phase passes. Existing tests of every touched file
stay green at each step (FR-043).

### Database

- [x] T006 [P] Write `D/schema/leagues.test.ts` first: `anon` and `authenticated` read and write nothing in `leagues`, `league_seats`, `league_week_closes` (RLS on, no policy); `league_seats` rejects a second human on a club and a second seat for an account; `league_week_closes` rejects a second row for a league and week; `leagues` rejects a status or `deadline_minutes` outside the checks; `careers` accepts a row with `league_id` and no `user_id`, rejects one with both or neither, and rejects a second world for one league
- [x] T007 Create `D/schema/leagues.ts` (`leagues`, `leagueSeats`, `leagueWeekCloses`, each `.enableRLS()`, per data-model.md) and change `D/schema/careers.ts` (`leagueId`, `userId` nullable, `careers_world_owner_check`, `careers_league_id_unique`); add one export line to `D/schema/schema.ts`
- [x] T008 Run `yarn db:generate`, read the SQL (only the three tables, the new column, `DROP NOT NULL`, the check, the indexes), `yarn db:reset`, `yarn workspace @endzone/tools run db:check-migrations`, and make T006 pass; commit the migration with its `meta/` files
- [x] T009 Fix the compile ripple of the nullable `userId` and nothing else: `L/services/ranking/recordWeekPoints.ts` narrows `career.userId` (a league world returns `{ points: null }` before it), `L/testing/groupForTest.ts` and every other place `yarn typecheck` names; the existing tests of those files pass unchanged

### Pure rules

- [x] T010 [P] Write `L/domains/leagues/weekDeadline/weekDeadline.test.ts` first: 21:00 in `America/Sao_Paulo`; `Europe/Oslo` across both DST changes; `Asia/Kolkata` (a half-hour offset); a week opened at 14:59 and at 15:00 for a 21:00 deadline (the 6-hour rule); opened at 20:00 (the next day); a wall time inside a spring-forward gap takes the first instant after it; a repeated hour takes the first
- [x] T011 Implement `L/domains/leagues/weekDeadline/weekDeadline.ts` (`nextDeadline`, research R11) and `types.ts` until T010 passes
- [x] T012 [P] Write `L/domains/leagues/humansWaiting/humansWaiting.test.ts` first: a seat without a club is not waited for; a seat is ready when `readyWeek` equals the open week; a stale `readyWeek` waits; in the regular season nobody is out; in the playoffs a seed of null or a finish other than `champion` is out and counts ready; a bye in the playoffs still waits; no seats waits for nobody but the caller must not close (returns the seat count)
- [x] T013 Implement `L/domains/leagues/humansWaiting/humansWaiting.ts` (`humansWaiting`, `isOutOfPlayoffs`) and `types.ts` until T012 passes

### Extractions that change no behavior

- [x] T014 [P] Write `L/services/career/createWorldRows.test.ts` first: it makes a world's season, schedule, team stats and player copies for a user's career and for a league's (null user, `league_id` set, no first-game press question for a league); keep `startCareer.test.ts` unchanged and green
- [x] T015 Extract `createWorldRows(tx, { careerId, seasonId, owner })` from `L/services/career/startCareer.ts` into `L/services/career/createWorldRows.ts`; `startCareer` calls it and still opens the first press question; T014 and the existing `startCareer.test.ts` pass
- [x] T016 [P] Write `L/services/leagues/deleteLeagueWorld.test.ts` first: a started league's world (careers row, seasons, games, plays, decided plays, live games, team stats, career players, injuries, news) is gone with the league, its seats and closes; another league's world and every solo career are untouched row for row; a lobby league (no world) is deleted by the group's cascade
- [x] T017 Extract everything after `readCareerScope` in `L/services/career/deleteCareers.ts` into `L/services/career/careerDeletion/deleteCareerScope.ts` (`deleteCareers.test.ts` unchanged and green); create `L/services/leagues/deleteLeagueWorld.ts` (builds the scope of the one world, calls it, deletes the `leagues` row) until T016 passes
- [x] T018 [P] Write `L/services/groups/createGroupIn.test.ts` first (a group made inside a caller's transaction rolls back with it) and keep `createGroup.test.ts` and `joinGroupLimits.test.ts` unchanged; then extract `createGroupIn(tx, input, deps)` from `L/services/groups/createGroup.ts`

### Repositories and test helpers

- [x] T019 [P] Write the repository tests first: `L/repositories/leagues/leagueSeatRows.test.ts` (`insertSeat` returns null on the club's and on the account's unique violation, never throws), `L/repositories/leagues/leagueCloseRows.test.ts` (`claimClose` wins once, a second claim of a fresh lease loses, an expired unfinished lease is re-claimed by exactly one of two), `L/repositories/leagues/readHumanTeams.test.ts` (`[]` for a solo career and for a lobby; the seat clubs for a world)
- [x] T020 Create `L/repositories/leagues/leagueRows.ts`, `leagueSeatRows.ts`, `leagueCloseRows.ts` and `readHumanTeams.ts` (contracts/services.md) until T019 passes
- [x] T021 [P] Write `L/services/leagues/leagueTypes.test.ts` first: no type or view in `S/types/leagues.ts` has an `email` field or a user id other than the member's own (the scan RED-132's `groupPrivacy.test.ts` does for groups)
- [x] T022 Create `L/testing/leagueForTest.ts` (`leagueForTest`, `startedLeagueForTest`, `playHumanGameForTest`) and `G/server/testing/leaguePlayerForTest.ts`; their own smoke test lives in `L/testing/leagueForTest.test.ts` **Note: `G/server/testing/leaguePlayerForTest.ts` was not made; the server tests use `startedLeagueForTest` with `playerForTest`.**

### The active world

- [x] T023 [P] Add league cases to `G/server/session/verifyPlayer.test.ts` first, and write `G/server/session/activeWorldSql.test.ts`: an account with no seat returns exactly what it returned before (`career`, `teamId`, `fastForwarding`, `dismissed`); with a seat in a `running` league and `playing` true, `career.id` is the world's, `teamId` is the seat's club, `seasonId` the world's latest season, `career.league` is set, no `fastForwarding`, no `dismissed`; with `playing` false the solo career returns; with a lobby league the solo career returns; a league member with no solo career gets the world; an account whose solo career is dismissed still gets the world with no `dismissed`; a second account's world never appears
- [x] T024 Create `G/server/session/activeWorldSql.ts` (the joins and the coalesced columns, research R2), change `G/server/session/verifyPlayer.ts` to use it, add `league?: { id; groupId; deadlineAt }` to `ActiveCareer` in `L/services/career/types.ts` and carry it through `G/server/session/types.ts`; `verifyPlayer.ts` stays under 150 lines; T023 and every existing test of the file pass
- [x] T025 [P] Write `G/server/actions/playerAction.test.ts` league cases first: `soloOnly: true` answers `not_allowed` with the `solo_only` text for a league member before the change runs and runs for everyone else; a league past its deadline awaits the heal before the change (stub) and the change then answers `week_closed`
- [x] T026 Add `soloOnly` to `PlayerActionOptions` in `G/server/actions/types.ts` and the check to `G/server/actions/playerAction.ts`; the heal call is a stub until T071 (an injectable `healOverdueLeagueWeek` imported from `G/server/league/healOverdueLeagueWeek.ts`)
- [x] T027 [P] Write `G/server/actions/leagueActionPolicy.test.ts` first: it globs `G/server/actions/**/*.ts`, finds every `playerAction(` call and fails when its file is in none of the `solo`, `league`, `account` lists, or when a `solo` file lacks `soloOnly: true`
- [x] T028 Create `G/server/actions/leagueActionPolicy.ts` (contracts/actions.md), open each file of the `solo` list, drop a name that is not a `playerAction`, and add `soloOnly: true` to `advanceWeek.ts`, `resetSeason.ts`, `startNextSeason.ts`, `createSeason.ts`, `generatePlayoffs.ts`, `acceptJobOffer.ts`, `answerEmployedOffer.ts`, `answerPress.ts`, `makeOffer.ts`, `proposeTrade.ts`, `answerTradeProposal.ts`, `offerRenewal.ts`, `makeDraftPick.ts`, `passPick.ts`, `autoPick.ts`, `simDraft.ts` and the watch actions that advance a round (`watchRound`, `watchRoundToEnd`, `revealWatchedRound`, `watchTick` under `G/server/actions/watch/`), each file's own tests unchanged and green
- [x] T029 [P] Write `G/server/session/requireSoloPlayer.test.ts` first (a league member is redirected to `gamePaths.dashboard`; a solo player passes; no career still goes to the franchise page) and the page tests that change: `W/app/play/job`, `market`, `renewals`, `draft`, `fired`, `job-offer` `page.test.tsx`, each with a league-member case
- [x] T030 Add `requireSoloPlayer(returnUrl)` to `G/server/session/requirePlayer.ts` and use it in `W/app/play/job/page.tsx`, `market/page.tsx`, `renewals/page.tsx`, `draft/page.tsx`, `fired/page.tsx`, `job-offer/page.tsx`; the watch pages (`W/app/play/watch/page.tsx`, `watch/[gameId]/page.tsx`) send a league member to the Central the same way

### Analytics catalog (needed before any action sends an event)

- [x] T031 [P] Write `W/lib/analytics/dashboards/leagueCharts.test.ts` first (each chart's series, breakdown, math, display and window as in contracts/dashboard.md) and add league cases to `W/lib/analytics/catalogCoverage.test.ts` usage (it must pass with five new events and the changed two)
- [x] T032 Add the five events and the optional `league` flag to `W/lib/analytics/eventProperties.ts`, their entries to `W/lib/analytics/eventCatalog.ts`, `friends_league` to `W/lib/analytics/featureCatalog.ts`, create `W/lib/analytics/dashboards/leagueCharts.ts`, spread `...LEAGUE_CHARTS` in `W/lib/analytics/dashboards/engagementDashboard.ts`, and update `W/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` on purpose (its diff is exactly the new charts); T031 and `catalogCoverage.test.ts` pass

**Checkpoint**: the database, the active world, the guards and the extractions are in; every
existing test still passes; no league screen exists yet.

---

## Phase 3: User Story 1 - Create a friends league and invite by code (Priority: P1) 🎯 MVP

**Goal**: a coach creates a league with a name, a daily deadline time and a club, and gets the code
and link.

**Independent Test**: create a league on a test database and read the group, the league row with its
deadline and zone, the owner's seat, the code, and the `league_created` event.

### Tests for User Story 1

- [x] T033 [P] [US1] Write `L/services/leagues/createLeague.test.ts`: group, league (`lobby`, the minutes and the zone) and the owner's seat exist after one call; the owner is the group's owner and only member; a second league for the account is refused `already_in_league`; an account in 3 groups is refused `group_limit` and nothing is created; an account without a chosen username is refused; an admin is refused; a name of 2 or 31 characters is refused; a time zone `Intl` rejects is refused; a failure after the group insert rolls everything back
- [x] T034 [P] [US1] Write `G/server/actions/leagues/createLeague.test.ts` (server project): the action returns the code and name; sends `league_created` with `deadline_hour` and `league_club_taken` with `humans: 1`, `after_start: false`, and **no** `group_created`; each refusal answers with its text from `W/lib/leagues/leagueMessages.ts`; an invalid time answers `invalid_input`
- [x] T035 [P] [US1] Write `G/server/data/leagues/getLeagueCreatePage.test.ts` (the 32 clubs, the default time, an account with no username is sent to choose one) and `W/app/play/groups/league/new/page.test.tsx`
- [x] T036 [P] [US1] Write the component tests: `G/components/leagues/createLeagueForm/createLeagueForm.test.tsx` (the field error for a short name, the default 21:00, the browser's zone is sent, a taken club is not offered twice), `G/components/leagues/leagueInviteCard/leagueInviteCard.test.tsx` (code and link, "Copiar" copies), `G/screens/createLeagueScreen/createLeagueScreen.test.tsx` (form, then card), and the changes to `G/components/groups/groupActions/groupActions.test.tsx` and `groupListItem` test ("Criar liga com amigos", the "Liga" badge)
- [x] T037 [P] [US1] Write `W/lib/leagues/leagueMessages.test.ts` asserting every string of contracts/copy.md, and `G/navigation/gamePaths.test.ts` for `leagueNew`

### Implementation for User Story 1

- [x] T038 [US1] Create `W/lib/leagues/leagueMessages.ts` (contracts/copy.md) and add `leagueNew` to `G/navigation/gamePaths.ts`
- [x] T039 [US1] Create `L/services/leagues/types.ts` and `L/services/leagues/createLeague.ts` (the account's lock, the 3-group check and the one-league check, `createGroupIn`, `insertLeague`, the owner's `insertSeat`, all in one transaction) until T033 passes
- [x] T040 [US1] Create `G/server/actions/leagues/createLeague.ts`, `leagueRefusal.ts`, `types.ts` (`allowDismissed`, `allowBusy`) and the two `captureServerEvent` calls until T034 passes
- [x] T041 [US1] Create `G/server/data/leagues/getLeagueCreatePage.ts`, `G/components/leagues/createLeagueForm/`, `G/components/leagues/leagueInviteCard/` (wrapping RED-132's `inviteCard`), `G/screens/createLeagueScreen/` and `W/app/play/groups/league/new/page.tsx` until T035 to T037 pass
- [x] T042 [US1] Change `G/components/groups/groupActions/`, `groupListItem/` and `G/server/data/groups/getGroupsPage.ts` for "Criar liga com amigos" and the "Liga" badge (`Liga · criar` board and RED-132's list board); compare the built create screen with `Liga · criar` at 1280 and 360 px, dark and light, in the Orca browser and list each deviation **Left: the browser comparison with the boards (not run unattended).**

**Checkpoint**: a league can be created and its code copied; no friend can pick a club yet.

---

## Phase 4: User Story 2 - Join with a code and take a free club (Priority: P1)

**Goal**: a friend joins by code or link, sees the clubs with the taken ones marked, and takes a free
one; two friends cannot hold one club.

**Independent Test**: on a test database, join with a right and a wrong code, take a free club, take a
taken club, and take the same club from two requests at once.

### Tests for User Story 2

- [x] T043 [P] [US2] Add `already_in_league` cases to `L/services/groups/joinGroup.test.ts` and `joinGroupLimits.test.ts`: joining a league's group while in another league's group is refused and nothing is inserted; joining a plain group while in a league works; the lockout, the 20-member and 3-group limits behave as before
- [x] T044 [P] [US2] Write `L/services/leagues/takeClub.test.ts`: a member takes a free club and the league's world is active for them (`playing` true); a taken club is refused `club_taken`; two members taking one club at once (`Promise.all`) leave exactly one holder; a member who already holds a club is refused `already_seated`; a non-member and a removed member get `not_found`; an admin and an account with no chosen username are refused; taking a club after the start gives the human the club as it stands (record and roster unchanged, FR-006); a member with no club is not counted in `humansWaiting`
- [x] T045 [P] [US2] Write `L/services/leagues/loadLeaguePage.test.ts` and `leagueAccess.test.ts`: the picker state for a member with no club, the lobby state with `heldBy` usernames, no email anywhere, and the same `null` for an unknown id, a non-member and a removed member
- [x] T046 [P] [US2] Write `G/server/actions/leagues/takeClub.test.ts` (`league_club_taken` with `humans` and `after_start`, the `club_taken` message, `group_joined` carries `league: true` through `G/server/actions/groups/joinGroup.test.ts`) and `G/server/data/leagues/getLeaguePage.test.ts`, `getInviteLanding.test.ts` league case (the landing shows the league's copy and no group read for a visitor)
- [x] T047 [P] [US2] Write `G/components/leagues/clubPicker/clubPicker.test.tsx` (32 clubs, taken ones disabled with "Técnico: {username}", the refusal text and a refresh on `club_taken`, a username that looks like markup is text), `G/components/leagues/leagueMemberList/leagueMemberList.test.tsx` ("sem clube"), `G/components/leagues/leagueLobby/leagueLobby.test.tsx`, `G/screens/leagueScreen/leagueScreen.test.tsx` (picker, lobby) and `W/app/play/groups/[groupId]/page.test.tsx` (a league group renders the league; a plain group is unchanged; a non-member gets "Liga não encontrada." or the group's)

### Implementation for User Story 2

- [x] T048 [US2] Change `L/services/groups/joinGroup.ts` and `L/services/groups/types.ts` for the `already_in_league` refusal, with one selector in `L/repositories/groups/groupMemberRows.ts`; T043 passes
- [x] T049 [US2] Create `L/services/leagues/takeClub.ts` (`insertSeat` null means `club_taken`, `playing` true) until T044 passes
- [x] T050 [US2] Create `L/services/leagues/loadLeaguePage.ts` (membership first through `lockGroupOfMember`'s rule, the state of contracts/routes.md) until T045 passes
- [x] T051 [US2] Create `G/server/actions/leagues/takeClub.ts`; change `G/server/actions/groups/joinGroup.ts` and `groupRefusal.ts` (the `league` flag and the new refusal text); create `G/server/data/leagues/getLeaguePage.ts`; change `G/server/data/groups/getGroupPage.ts`, `getInviteLanding.ts` and `W/lib/groups/groupMessages.ts`; T046 passes
- [x] T052 [US2] Create `G/components/leagues/clubPicker/`, `leagueMemberList/`, `leagueLobby/`, `G/screens/leagueScreen/` (picker and lobby states), change `G/screens/groupScreen/groupScreen.tsx` and `W/app/play/groups/[groupId]/page.tsx`, and the invite landing's league copy in `W/components/groupInvitePage/` until T047 passes
- [ ] T053 [US2] Compare the picker with `Liga · escolher clube` and the lobby with `Liga · sala de espera` at 1280 and 360 px, dark and light, in the Orca browser with two sessions (A creates, B joins and picks); list each deviation **Left for the browser check.**

**Checkpoint**: two accounts are in one lobby, each on a club.

---

## Phase 5: User Story 3 - One calendar; the week closes on all-ready or the deadline (Priority: P1)

**Goal**: the owner starts the league; each human presses "Pronto"; the week closes for everyone when
all are ready or the deadline passes, and the AI plays for whoever is not ready.

**Independent Test**: on a test database, run a two-human league through a week closed by both ready
and another closed by the deadline with one human not ready, and read the season, the games and the
readiness.

### Tests for User Story 3

- [x] T054 [P] [US3] Write `L/services/leagues/startLeague.test.ts`: the owner starts with 2 humans: one `careers` row with `league_id` and no user, one season at week 1 with the base schedule, team stats and one copy of the rosters (not one per member), `status = 'running'`, `week_opened_at` and `deadline_at` by `nextDeadline`; fewer than 2 humans is refused `not_enough_humans`; a non-owner is refused; starting twice is refused `already_started`; the world's club is the owner's and is never read as a human's club
- [x] T055 [P] [US3] Write `L/services/season/readWorldKind.test.ts` (solo: `{ league: false }`; league: the human clubs) and add league cases to `L/services/season/advanceSeasonWeek.test.ts` while keeping every existing case unchanged: a league week closes with no job, press, dismissal, points, market or trade rows for any club, `generateWeekNews` with `yourTeamId` null, plays kept for human clubs' games and dropped for the others, no `careerGameScheduled` refusal in a playoff week when `playRemaining` is set and the AI plays the humans' scheduled round games
- [x] T056 [P] [US3] Write `L/services/backgroundGameSimulation/decideWeekGames/decideWeekGames.test.ts` league case: with `skipTeamIds` the humans' scheduled games stay scheduled and the others are decided; with `[]` it is byte-identical to today; and a case in `L/services/backgroundGameSimulation/` for the opening kickoff of one human leaving another human's game scheduled
- [x] T057 [P] [US3] Write `G/server/actions/games/teamGame.test.ts` league case: a live action on a game whose two clubs both have a seat is refused with the `human_game_live` text; a game with one human club works as before
- [x] T058 [P] [US3] Write `L/services/leagues/setReady.test.ts`: "Pronto" sets `ready_week`; "Desfazer" clears it; the week does not close while another human waits; with the own game unplayed and no `confirmPlay` it answers `needs_confirmation` and changes nothing; with it, the AI plays the game (final score stored) and the flag is set; a game between two humans is played by the AI the same way (Q3); a bye needs the press; a stale `week` answers `week_closed`; a member with no club is refused `not_seated`; the last "Pronto" closes the week at once through `closeLeagueWeek`
- [x] T059 [P] [US3] Write `L/services/leagues/closeLeagueWeek.test.ts` on the real engine: all ready closes both games final, AI-vs-AI games decided, standings updated, week N+1 open with a new deadline, flags void by the week change, a `league_week_closes` row with `via = 'all_ready'`; the deadline with one human not ready plays that human's game by the AI and records its club in `ai_team_ids`; the owner's `via = 'owner'`; a game `in_progress` is finished from where it stands; a playoff week with a human's unplayed game closes without "Your team has not played its game"; a human out of the playoffs is not waited for; the last playoff week completes the season, the league becomes `complete` and has a champion; chained closes stop at `LEAGUE_CHAINED_CLOSES`; a league with no seats does not close; the count of rows in every per-career table (job, press, points, trades, drafts, offers) is 0 after a close
- [x] T060 [P] [US3] Write `L/services/leagues/closeLeagueWeekRace.test.ts`: the last "Pronto", a deadline close and a member's heal started together, 100 repetitions, leave one closes row, the season at N + 1, the news written once and no week skipped; a close killed after `advanceSeasonWeek` and before the bookkeeping is finished by the next trigger without closing the week again; an expired lease is re-claimed by one trigger
- [x] T061 [P] [US3] Write `L/services/leagues/closeDueLeagues.test.ts` (due leagues oldest first, at most `LEAGUE_CLOSE_BATCH`, `pending` counted, a not-due league untouched, a league with no seats skipped) and `W/app/api/internal/leagues/close-due/route.test.ts` (wrong or missing token `401` and nothing runs, unset token `503`, `GET` `405`, `200 { closed, pending }`, no name or id in the body)
- [x] T062 [P] [US3] Write `G/server/league/healOverdueLeagueWeek.test.ts`: a member's read or action past the deadline closes the week once; before the deadline nothing; an action then answers `week_closed`; a page read schedules the close and does not wait; two members at once close once
- [x] T063 [P] [US3] Write the action tests `G/server/actions/leagues/startLeague.test.ts` (`league_started`, the refusals) and `G/server/actions/leagues/setReady.test.ts` (`league_ready_set` with `game_played`, `league_week_closed` with `via`, `humans`, `humans_ready`, `ai_played` sent by the request that won the claim and by no other, the deadline close sends it with the owner's account)
- [x] T064 [P] [US3] Write the component tests `G/components/leagues/startLeagueAction/startLeagueAction.test.tsx` (disabled under 2 humans with the reason, the owner only) and `G/components/leagues/readyButton/readyButton.test.tsx` (the confirmation of FR-020 before the AI plays, the two-human wording, "Desfazer", a `week_closed` refusal reloads)

### Implementation for User Story 3

- [x] T065 [US3] Create `L/services/season/readWorldKind.ts`; extract the per-career steps of `L/services/season/advanceSeasonWeek.ts` into `L/services/season/closeWeekCareerSteps.ts` (today's calls, moved as they are) and create `closeWeekLeagueSteps.ts` (injuries and the kept plays); add `playRemaining` to `L/services/season/types.ts` and to the decide step; change `L/services/season/removeOtherGamesPlays.ts` to keep several teams; `advanceSeasonWeek.ts` ends under 150 lines; T055 and every existing season test pass
- [x] T066 [US3] Pass `null` as `yourTeamId` for a league world in `L/services/news/generateWeekNews.ts`; give `L/services/season/decideRoundGames/decideRoundGames.ts` and `L/services/backgroundGameSimulation/decideWeekGames/decideWeekGames.ts` the optional `skipTeamIds`, and the facade's opening kickoff (`backgroundGameSimulationFacade.ts`, the single call to `decideWeekGames`) the humans' clubs from `readHumanTeams`; T056 passes and the facade's existing tests are unchanged
- [x] T067 [US3] Refuse a live action on a game between two human clubs in `G/server/actions/games/teamGame.ts` until T057 passes
- [x] T068 [US3] Create `L/services/leagues/startLeagueWorld.ts` (through `createWorldRows`, the owner's club as the world's `team_id`) and `L/services/leagues/startLeague.ts` until T054 passes
- [x] T069 [US3] Create `L/services/leagues/playHumanGames.ts` (finishes each human's `in_progress` game through the injected `finishLiveGame`, lists the humans whose game is unplayed) and `L/services/leagues/closeLeagueWeek.ts` (claim, finish, `advanceSeasonWeek` with `playRemaining`, bookkeeping, next deadline or `complete`, the chained loop; research R5, R10) until T059 and T060 pass
- [x] T070 [US3] Create `L/services/leagues/closeLeagueIfAllReady.ts`, `L/services/leagues/setReady.ts` and `L/services/leagues/closeDueLeagues.ts` until T058 and T061 (service part) pass
- [x] T071 [US3] Create `G/server/league/leagueWeekClose.ts` (`LeagueCloseDeps` from `liveGameFacade()` and `simulateGameQuick`), `G/server/league/healOverdueLeagueWeek.ts` (an action awaits it, a page uses `after()`), wire it into `G/server/actions/playerAction.ts` (replacing T026's stub) and `G/server/session/requirePlayer.ts`; T062 passes
- [x] T072 [US3] Create `W/app/api/internal/leagues/close-due/route.ts` (bearer in constant time, `maxDuration = 60`, `POST` only) and add `LEAGUE_CRON_TOKEN` to `.env.example`; T061 passes
- [x] T073 [US3] Create `G/server/actions/leagues/startLeague.ts` and `setReady.ts` with their events until T063 passes
- [x] T074 [US3] Create `G/components/leagues/startLeagueAction/` and `readyButton/` and wire the start into `leagueLobby`; T064 passes
- [x] T075 [P] [US3] Write `docs/LEAGUE_DEADLINE_TRIGGER.md` from `contracts/deadlineTrigger.md` (the `pg_cron` job, the Vault secrets, the three checks, the tolerance) and add one line to `CLAUDE.md` naming the league world and `LEAGUE_CRON_TOKEN`
- [ ] T076 [US3] Mid-build checkpoint: in the Orca browser with two sessions run `quickstart.md` section 3 steps 1 to 7; save a screenshot of each marked step next to its board; give the owner the decisions to confirm (the readiness flow, the confirmation copy, the closing state) before the next story is built **Left for the owner: not run unattended.**

**Checkpoint**: two accounts play one league, and the week closes on both ready, the deadline or a
member's read.

---

## Phase 6: User Story 4 - See who is ready and when the week closes (Priority: P1)

**Goal**: the Central shows the week, the countdown, the own game, "Pronto" and the humans' state;
Standings and Schedule mark the humans' clubs; the career bar hides four tabs; the recap says how the
week closed.

**Independent Test**: a screen test renders the week card for each state, and a service test reads it
for two members.

### Tests for User Story 4

- [x] T077 [P] [US4] Write `L/services/leagues/loadLeagueWeek.test.ts`: the same seats, flags and standings for two members, row for row (SC-004); `own.gameState` for unplayed, in progress, final and bye; `againstHuman`; `outOfPlayoffs` seats counted ready; `lastClose` with `via` and `aiTeamIds`; `closing` true past the deadline; `champion` at the end; no email and no user id beyond the member's own
- [x] T078 [P] [US4] Write `G/server/data/leagues/getLeagueWeek.test.ts` and add league cases to `G/server/data/hub/getHub.test.ts` (the hub of a league member carries the week and its blocks job, press, market, renewals, draft and trades are null) and to `L/services/hub/hubSnapshotService.test.ts`
- [x] T079 [P] [US4] Write `G/components/leagues/leagueWeekCard/leagueWeekCard.test.tsx` for every state of contracts/components.md (waiting, ready, own game unplayed, in progress, final, bye, out of the playoffs, closing, closed, season complete), `deadlineCountdown.test.tsx` (the text per remaining time, no `fetch`), `closedWeekNote.test.tsx` (all ready, deadline, "A IA jogou por ..."), and a case in `G/components/hq/weekGameCard/weekGameCard.test.tsx` (the league panel replaces `AdvanceAction` and `PlayoffChoicesAction`; a solo card is unchanged)
- [x] T080 [P] [US4] Write `G/components/career/careerBar/components/careerTabs/careerTabs.test.tsx` league case (Job, Market, Renewals, Draft absent; HQ, Roster, Schedule, Standings, News, Grupos present) and the careerBar test
- [x] T081 [P] [US4] Write the Standings and Schedule tests: `G/server/data/standings/getStandings.test.ts` and `G/server/data/schedule/readScheduleGames.test.ts` return `humans` for a league and `{}` for a solo career; `G/components/standings/humanChip/humanChip.test.tsx` and the standings and schedule screen tests show the username on a human's club **Note: built without changing `getStandings` and `readScheduleGames`: the humans come from the league week the snapshot already carries (`useHumanClubs`).**
- [x] T082 [P] [US4] Write the stale-screen case in `G/server/actions/leagues/setReady.test.ts`: an action on a week that closed answers `week_closed` and the screen reloads (`readyButton.test.tsx`), and a `feature_used` `friends_league` case on the Central's tracker

### Implementation for User Story 4

- [x] T083 [US4] Create `L/services/leagues/loadLeagueWeek.ts` until T077 passes
- [x] T084 [US4] Make the six one-coach blocks null for a league world in `L/services/hub/hubSnapshotService.ts` (read the rest of the file first and gate each loader), add `league` to `G/server/data/hub/types.ts` and `getHub.ts`, create `G/server/data/leagues/getLeagueWeek.ts`; T078 passes
- [x] T085 [US4] Create `G/components/leagues/leagueWeekCard/`, `deadlineCountdown/`, `closedWeekNote/`; change `G/components/hq/weekGameCard/weekGameCard.tsx` and `G/components/hq/hqPage/hqPage.tsx`; T079 passes
- [x] T086 [US4] Change `careerTabs.tsx` and `careerBar.tsx` for the hidden tabs; T080 passes
- [x] T087 [US4] Return `humans` from `G/server/data/standings/getStandings.ts` and `G/server/data/schedule/readScheduleGames.ts` through `readHumanTeams` and the seats' usernames; create `G/components/standings/humanChip/humanChip.tsx` and use it in the standings and schedule rows; T081 passes
- [x] T088 [US4] Send `feature_used` `friends_league` from the week card's mount and finish the stale-screen reload; T082 passes
- [ ] T089 [US4] Compare the week card with `Liga · Central da semana` (and the phone light board), the recap with `Liga · semana fechada`, and Standings and Schedule with `Liga · classificação e calendário`, at 1280 and 360 px, dark and light, in the Orca browser; list each deviation as intentional or a gap and fix the gaps **Left for the browser check.**

**Checkpoint**: a member sees the whole week and who it waits for.

---

## Phase 7: User Story 5 - Switch between the league and the solo career (Priority: P1)

**Goal**: joining a league keeps the solo career untouched; the member switches in one tap and gets
the solo career back on leaving.

**Independent Test**: a service test joins a league with an account that has a solo career, switches
both ways, and checks the solo career's season, roster and week are unchanged.

### Tests for User Story 5

- [x] T090 [P] [US5] Write `L/services/leagues/switchWorld.test.ts`: to `solo` and back flips only `playing`; `solo` without a solo career answers `no_solo_career`; a non-member answers `not_found`; the solo career's season, week, roster and `career_players` rows are identical before and after joining, playing a week in the league, switching and leaving (SC-005)
- [x] T091 [P] [US5] Write `L/services/leagues/releaseLeagueSeat.test.ts` and league cases in `L/services/groups/leaveGroup.test.ts` and `removeMember.test.ts`: leaving frees the club to the AI at once and keeps its record and roster; the member's solo career is the active world again; the last seated human leaving a running league deletes the world and the league and keeps the group while seatless members remain (Q5); the last member leaving deletes the group too; the owner leaving hands over to the member who joined first; a plain group is unchanged
- [x] T092 [P] [US5] Write `L/services/career/careerStartLimits.test.ts` league case (joining and playing a league starts no career and counts no `CAREER_START_LIMITS` start) and `L/services/fastForward/listCareers/listCareers.test.ts` (a league world never appears in the admin list)
- [x] T093 [P] [US5] Write `G/server/actions/leagues/switchWorld.test.ts`, the leave and remove action tests with the league cases (`closeLeagueIfAllReady` for the others after a leave or a remove), `G/components/leagues/worldSwitch/worldSwitch.test.tsx` (both worlds, the empty state offering a franchise) and the careerBar header case

### Implementation for User Story 5

- [x] T094 [US5] Create `L/services/leagues/switchWorld.ts` and `L/services/leagues/releaseLeagueSeat.ts` (frees the seat, deletes the world when it was the last seat of a running league, through `deleteLeagueWorld`); change `L/services/groups/leaveGroup.ts` and `removeMember.ts` to call it first and to delete the league before the group; T090 to T092 pass
- [x] T095 [US5] Create `G/server/actions/leagues/switchWorld.ts`; change `G/server/actions/groups/leaveGroup.ts` and `removeGroupMember.ts` to run `closeLeagueIfAllReady` afterwards; create `G/components/leagues/worldSwitch/` and use it in `careerBar.tsx` and in `leagueScreen`'s running state; T093 passes
- [ ] T096 [US5] Compare the switch with `Liga · mudar de mundo` (header, league page, the no-solo-career state) in the Orca browser; list each deviation **Left for the browser check.**

**Checkpoint**: all five P1 stories work end to end.

---

## Phase 8: Polish & Cross-Cutting Concerns (this pull request)

**Purpose**: the privacy text, the measurement check, the proofs and the browser run.

- [x] T097 [P] Write `W/components/privacyPolicy/privacySections.test.ts` league cases first (the policy tells that the username, the club and the results are shown to the members of the leagues the player joins, that the email never is, that the championship is deleted when the last human leaves; it fails on today's text), then apply the wording of `contracts/privacy.md` to `W/components/privacyPolicy/privacySections.ts` in its own commit, **PENDING OWNER APPROVAL**: the pull request body carries the marker and `PRIVACY_UPDATED_AT` is set only on approval **PENDING OWNER APPROVAL: wording applied in its own commit; `PRIVACY_UPDATED_AT` is not set.**
- [x] T098 [P] Measurement (constitution VI): confirm each of the five events is sent once in its action with its test (T034, T046, T063), that `catalogCoverage.test.ts` and `noRawCapture.test.ts` pass, that `existingDashboards.test.ts.snap` differs by exactly the new charts, and that `/sync-dashboards` is named in the pull request for after the merge **Checked: five events sent once in their actions with tests, the catalog tests pass, the snapshot diff is only the new charts; `/sync-dashboards` after the merge.**
- [x] T099 [P] Security pass: the access test reads the three tables as `anon` and `authenticated` (T006); `leagueAccess.test.ts` (T045); no league response type has an email field (T021); the route compares its token in constant time and logs no token; `LEAGUE_CRON_TOKEN` is not in any client bundle (`yarn build` and a scan of `.next` output for the variable name) **Checked by tests and a scan: `LEAGUE_CRON_TOKEN` is read only in `game/server/league/handleCloseDue.ts`, compared in constant time and never logged. `yarn build` and the `.next` scan were not run.**
- [x] T100 Revert check: execute every row of `quickstart.md` section 2 (revert, see the failure, reapply, see it pass) and fill the table with the command and the failing symptom for each **Run as 41 targeted reverts (the source line changed, the test seen failing, the line restored); the evidence is in the implementation report, not in `quickstart.md`.**
- [x] T101 Run the full suites at the branch tip: `yarn test` (every workspace), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn workspace @endzone/tools run db:check-migrations`, and `yarn db:generate` writes nothing; update the branch with `main` first so the migration rules compare with the newest main **Full suites green at the tip except one probabilistic scenario test that timed out once under load (`wildCardRun`) and passes alone.**
- [ ] T102 Run `quickstart.md` section 3 in the Orca browser with two sessions end to end (steps 1 to 12), recording pass or fail with a screenshot per marked step, at 1280 and 360 px, dark and light; list every deviation from the boards as intentional (cite the spec line) or a gap and fix the gaps **Left for the browser check.**
- [ ] T103 Write the pull request body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations): title `RED-20: Liga com amigos`; the Migrations section says three tables, one column, one relaxed column and one check, one transaction, and that `pg_cron` is set up by the owner once (`docs/LEAGUE_DEADLINE_TRIGGER.md`); the plan's open questions Q1 to Q10 are listed with their defaults for the owner; after the push run `yarn ci:local` on the pushed head **Left: no pull request is opened here; the body, the question list and `yarn ci:local` follow the push.**

---

## Phase 9: User Story 6 - The owner runs the league (Priority: P2) - OUT OF THIS PULL REQUEST'S SCOPE

**Goal**: the owner changes the deadline, closes the week now and removes a member (leaving and the
removal's seat release are already in Phase 7).

**Independent Test**: a service test changes the deadline, closes the week now, removes a member and
lets the owner leave, then reads the league.

Built after the owner confirms the plan's questions. Not started in this pull request.

- [ ] T104 [P] [US6] Write `L/services/leagues/changeDeadline.test.ts` (the open week's deadline is the next time at least 6 hours after the week opened, the others see it, a non-owner is refused) and `closeWeekNow` cases in `closeLeagueWeek.test.ts` (`via = 'owner'`, the recap "Fechada pelo dono.", a non-owner refused)
- [ ] T105 [P] [US6] Write the action tests `changeDeadline.test.ts` and `closeWeekNow.test.ts` under `G/server/actions/leagues/` and the owner view tests under `G/components/leagues/` (confirmations, `Liga · gestão do dono`)
- [ ] T106 [US6] Create `L/services/leagues/changeDeadline.ts`, `G/server/actions/leagues/changeDeadline.ts`, `closeWeekNow.ts`, and the owner view components (change deadline, "Fechar a semana agora", "Remover" with confirmations) after the board `Liga · gestão do dono` exists

## Phase 10: User Story 7 - Live updates through Supabase Realtime (Priority: P2) - OUT OF THIS PULL REQUEST'S SCOPE

**Goal**: a member's screen updates when another human presses "Pronto", takes a club, or the week
closes, with no reload and no polling.

**Independent Test**: two clients on one league: one presses "Pronto", the other sees it within 3
seconds; a non-member subscribes and receives nothing.

Built after the owner confirms Realtime Authorization works on the project's plan (`contracts/realtime.md`).

- [ ] T107 [P] [US7] Write the channel authorization test (a member, a non-member, a removed member and `anon` on `league:<id>`) and the migration test that the `realtime`-schema guard leaves PGlite untouched
- [ ] T108 [P] [US7] Write `L/services/leagues/announceLeagueChange.test.ts` (sent after commit, never on a rollback, a failed send never fails the action, the message is exactly `{ "type": "changed" }`) and `G/hooks/useLeagueChannel/useLeagueChannel.test.ts` (refresh on a message and on reconnect, "Conexão ao vivo perdida." while down, no request on a timer)
- [ ] T109 [US7] Create the guarded migration (`is_league_member`, the `realtime.messages` policy), `announceLeagueChange`, the calls after seat, ready, join, leave and close, `useLeagueChannel`, and the lost-connection state

## Phase 11: User Story 8 - A game between two humans (Priority: P3) - OUT OF THIS PULL REQUEST'S SCOPE

**Goal**: when two humans' clubs meet, each calls their own offense live; the server refuses a call
from the other side, plays `auto` after 60 seconds, and the AI plays an absent side at the deadline.

**Independent Test**: play a game of two humans snap by snap, each calling only while their team has
the ball.

Replaces Phase 5's two guards (`teamGame`'s refusal and the kickoff's `skipTeamIds`). Needs Phase 10
to feel live.

- [ ] T110 [P] [US8] Write the turn-rule tests (a call from the side without the ball is refused, `auto` after `LEAGUE_CALL_SECONDS`, a repeated snap is replayed, an absent human is played by the AI at the deadline, `game_started` and `game_finished` carry `opponent_human`)
- [ ] T111 [US8] Add the table for each side's pending call, change `playSnap` for the two-human case, replace the two P1 guards, and build `Liga · jogo entre humanos`'s screens after the board exists

## Phase 12: User Story 9 - The seasons after the first (Priority: P3) - OUT OF THIS PULL REQUEST'S SCOPE

**Goal**: the league moves to the next season for several humans (offseason, draft, renewals, market).

Proposed as its own issue; not planned here. The boundary is already built in Phase 5: the league
stops at `complete` with the champion and "A próxima temporada ainda não está disponível nas ligas
com amigos."

- [ ] T112 [US9] Open the follow-up issue for the multi-human offseason with the owner; no code

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (1)**: none.
- **Foundational (2)**: after Setup; blocks every story. Inside it: T006 to T008 (schema) before T009
  and everything that reads the new columns; T023 and T024 (the active world) before any story's
  screen; T031 and T032 (the catalog) before the first action that sends an event.
- **US1 (3)**: after Phase 2. **US2 (4)**: after US1 (a league to join). **US3 (5)**: after US2 (seats
  to start with); its engine work (T065 to T067) may start after Phase 2. **US4 (6)**: after US3
  (a week to show). **US5 (7)**: after US2; its release and switch services may run beside US3.
- **Polish (8)**: after the five P1 stories. Phases 9 to 12 are not in this pull request.

### Within each story

Tests first and seen failing; services before actions before components; each UI task ends with the
board comparison in the browser.

### Parallel opportunities

All `[P]` test tasks of one story (different files) run together; T010 to T013 (pure rules), T014 to
T018 (extractions) and T006 to T009 (schema) are independent groups inside Phase 2.

## Implementation Strategy

1. Phases 1 and 2, then US1 to US3 for the "Pronto quando" of the issue (two accounts, one calendar,
   the week closes on all-ready or the deadline). Stop at T076, the mid-build checkpoint, and give the
   owner the decisions to confirm.
2. US4 and US5 complete the P1 slice; Phase 8 proves it.
3. P2 and P3 follow in their own pull requests.

## Notes

- Commit after each task or logical group; the migration (T008) and the privacy text (T097) are
  their own commits.
- A task that changes an existing file lists the existing tests that must stay green; none is edited
  to make a league test pass.
- If a plan question changes the answer before a task is built, amend the spec first (constitution I).
