# Tasks: One Career per Player

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/careerScope.md](./contracts/careerScope.md),
[quickstart.md](./quickstart.md)

**Tests**: required (constitution II, FR-012, FR-014, FR-015). Each scoping test is shown failing
without its change before the change is kept.

**Organization**: by user story. Paths are relative to the repository root.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1, US2, US3 from spec.md

## Phase 1: Setup (records left by the previous issues)

- [x] T001 [P] Record RED-82's T029 in `specs/082-game-server-in-next/tasks.md`: PR #46 merged as
      cff49adb on 2026-10-20 19:21 UTC with `local-ci` green on a1efd8a9 (Actions blocked by
      billing), `/finish-issue RED-82` done (issue deleted, worktree and branch removed); still open
      from its quickstart: a real rebuild mid-game and a run with the Express stopped.
- [x] T002 [P] Record RED-84's T012 in `specs/084-pooler-query-hang/tasks.md`: full gates green,
      OpenQodex review `20261021-124500-689875a76f62` with no findings, PR #49 with `local-ci` green
      on baf50fd8, merged as 562404a2 on 2026-10-21 12:56 UTC. T008 (production check) stays open.

## Phase 2: Foundational (blocks every story)

- [x] T003 Add the schema (data-model.md): `careers` and `career_players` in
      `packages/database/src/schema/careers.ts` (RLS on, the partial unique index on active careers
      per user, `career_players` primary key and `(career_id, team_id)` index), `career_id` and the
      per-career year uniqueness in `packages/database/src/schema/seasons.ts`, both exported from
      `packages/database/src/schema/schema.ts`.
- [x] T004 Generate the migration with `yarn db:generate` into
      `supabase/migrations/<timestamp>_careers.sql`, add `drop policy if exists "users_select_public"
on public.users` to it (research D8, D9), and check it applies on PGlite (`yarn workspace
@endzone/database test`). Update the policy snapshot in
      `packages/backend/src/db/remoteSchemaMigration.test.ts` and the fixture in
      `realProjectTables.test.ts`.
  - 2026-10-21: `20261022020059_careers.sql` (drizzle-kit's, renamed, plus the policy drop;
    regenerated without `careers.current_season_id`, which made `careers` and `seasons` import each
    other and failed `yarn lint:arch`: the current season is the career's latest);
    PGlite applies it, `yarn db:generate` then reports no change. The two policy tests stayed green
    as they were: they check the real project's schema migration, which runs before this one.
- [x] T005 [P] Add `rosterOf(scope)` in `packages/league/src/repositories/roster/rosterOf.ts` (types
      in `types.ts` there): the base scope reads `players`, a career scope `players` joined to its
      `career_players` with the career's team, status, salary, contract, starter and depth columns,
      under the same column names (research D2). Test in `rosterOf.test.ts`: a career row with
      another status or team shows in the career scope and not in the base one.
- [x] T006 [P] Add `rosterScopeOfSeason(db, seasonId)` in
      `packages/league/src/repositories/roster/rosterScopeOfSeason.ts`: a season with a career gives
      that career's scope, the base season the base scope. Test beside it.
- [x] T007 Add `startCareer`, `endCareer` and `readActiveCareer` in
      `packages/league/src/services/career/` (one file each, types in `types.ts`), as research D4
      describes, in one transaction. Tests in `startCareer.test.ts`: the career's season has the
      base season's 256 games with new ids, scheduled and scoreless even when base games are
      completed; 32 zeroed `team_stats`; one `career_players` row per player with the base
      columns; a second active career for the same user is refused and leaves nothing behind; the
      start takes under 3 s on PGlite (SC-003). `endCareer.test.ts`: status `ended`, `ended_at` set,
      every row kept; `readActiveCareer` ignores ended careers.
- [x] T008 [P] Make `resolveCurrentSeasonId` consider only base seasons in its year fallback
      (`packages/league/src/services/season/resolveCurrentSeasonId.ts`). Test: with a career's 2026
      season present, it still answers the base season.
- [x] T009 The session carries the career: `verifyPlayer` reads the active career with the user
      (`packages/website/game/server/session/verifyPlayer.ts`, `types.ts`), `teamId` becomes the
      career's team and `career` holds `{ id, teamId, seasonId }`; `requireTeamPlayer` requires a
      career (`requirePlayer.ts`); nothing in `packages/website` reads or writes
      `users.favorite_team_id` any more (FR-008). Tests in `verifyPlayer.test.ts` and
      `requirePlayer.test.ts`: a user with a favorite team but no career has no team; an ended career
      is not the player's.
- [x] T010 Add `careerGame(player, gameId)` in
      `packages/website/game/server/liveGame/careerGame.ts`: the game, only when its season belongs
      to the player's active career, else an `ActionRefusal('not_found')` without writes; it replaces
      `actions/games/teamGame.ts` and `liveGame/isTeamGame.ts` (the live game also requires the
      career's team). Test: another career's game of the same team is refused.
- [x] T011 Move the site's test helpers to careers in `packages/website/game/server/testing/`: new
      `careerForTest` (through `startCareer`); `teamPlayerForTest`, `twoPlayersForTest`,
      `playerForTest` give the player a career; `teamGameForTest` picks games from the career's
      season. Update the site and league test files that picked the seeded season's games
      (`finalizeGameAtomic.test.ts`, `concurrentFinalization.test.ts`) so `yarn workspace
@endzone/website test` and `@endzone/league test` are green before the stories start.

**Checkpoint**: careers exist and the session knows them; no screen reads them yet.

## Phase 3: User Story 1 - Each player plays their own season (P1) MVP

**Goal**: every screen and change works on the caller's career only; four careers play at once.

**Independent test**: two careers; one plays, simulates and advances week 1; the other's screens
are unchanged and its own week-1 game plays (spec US1).

### Rosters through the career

- [ ] T012 [P] [US1] Read and write rosters through `rosterOf` in
      `packages/league/src/repositories/player/drizzlePlayerRepository.ts`,
      `repositories/stats/drizzlePlayerStatsRepository.ts`, `services/roster/rosterService.ts`,
      `services/roster/helpers.ts`, `services/roster/salaryCapService.ts`,
      `services/roster/rosterValidationService.ts`: each takes a roster scope; writes for a career
      scope go to `career_players`. Tests: a status change in a career leaves the base and another
      career untouched; the Express's calls pass the base scope.
- [x] T013 [P] [US1] The live worker, quick simulation and finalization take the roster scope from
      the game's season (`rosterScopeOfSeason`): `loadPlayersForWorker` in
      `packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`,
      `services/instantGame/prepareTeamRoster.ts`, `simulateInstantGame.ts`,
      `services/gameFinalization/gameFinalization.ts`. Test: a player set inactive in a career is
      not in that career's worker roster nor its finalization, and still is in another career's.
- [x] T014 [P] [US1] Leaders through the career's roster: `services/playerStatsTracker/playerStatsTracker.ts`
      and `findTeamPlayerLeaders.ts` take the season and its roster scope. Test with two careers'
      stats for the same player: each career's leaders show only its own numbers.
- [x] T015 [US1] `loadHubSnapshot` takes the career's season and roster scope
      (`packages/league/src/services/hub/hubSnapshotService.ts`); `getHub` passes the career
      (`packages/website/game/server/data/hub/getHub.ts`). Test: another career's results do not
      move the Central.

### Pages on the career's season

- [x] T016 [US1] Standings, stats and schedule queries take the career's season instead of
      `resolveCurrentSeasonId`: `data/standings/getStandings.ts`, `getRankings.ts`,
      `compareTeams.ts`, `getTeamStats.ts` (no fallback to another season's stats),
      `data/stats/getLeaders.ts`, `data/season/getCurrentSeason.ts`, `getPlayoffBracket.ts`,
      `getPlayoffSeeding.ts`, `data/schedule/getWeek.ts`, `readScheduleGames.ts`,
      `data/standings/readStandingsTab.ts` (under `packages/website/game/server/`). `getGames.ts` and
      `getTeamGames.ts` (with its plays count) gain the season filter they lack. Tests per query: the
      other career's games and stats never appear.
- [x] T017 [US1] Game pages through `careerGame`: `data/games/getGamePage.ts`, `gameTeams.ts`,
      `getPlays.ts`; another career's game is "not found". Tests.
- [x] T018 [P] [US1] Roster and team: `data/roster/getRoster.ts` and `data/me/getMyTeam.ts` read
      the career's roster and team; `data/league/getFranchiseRoster.ts` keeps the base rosters.
      Tests.

### Changes on the career

- [x] T019 [US1] `chooseTeam` starts a career through `startCareer` when the player has none and
      refuses with an active one (`packages/website/game/server/actions/me/chooseTeam.ts`; the
      client in `game/lib/franchise.tsx` keeps its call). Tests in `chooseTeam.test.ts`: the career
      and its season exist afterwards; a double submit makes one career.
- [x] T020 [US1] Live actions on the career: `actions/games/kickoff.ts`, `playSnap.ts`,
      `finishGame.ts`, `readLiveState.ts`, `liveChange.ts`, `currentWeekGame.ts` use `careerGame`
      and the career's season (current week only, as today). Tests: another career's game is refused
      without writes; the kickoff decides only the career's other games of the week.
- [x] T021 [P] [US1] `actions/games/simulateGame.ts` goes through `careerGame` (today it accepts any
      game). Test: simulating another career's game is refused and writes nothing; this test fails on
      the current code.
- [x] T022 [P] [US1] Roster changes on the career: `actions/roster/setPlayerStatus.ts` and
      `teamPlayerRow.ts` change the career's `career_players` row of a player on the career's team.
      Tests: a player of another team or the base roster is refused.
- [x] T023 [US1] Season tools on the career's season: `actions/season/advanceWeek.ts`,
      `createSeason.ts`, `resetSeason.ts`, `generatePlayoffs.ts`; the league's `resetSeason`
      (`packages/league/src/services/season/resetSeason.ts`) rebuilds a career's season from the base
      schedule (research D4 steps 3–4) and the playoffs insert into the career's season. Tests: a
      reset or advance in one career leaves another's games, stats and week untouched.
- [x] T024 [US1] The isolation test (FR-012, SC-001, SC-005) in
      `packages/website/game/server/careerIsolation.test.ts`: two careers; read every page query of
      [contracts/careerScope.md](./contracts/careerScope.md) for the second; in the first, a live game
      to the end, the rest of the week simulated, the week advanced; read again: identical. Every
      change of the first aimed at the second's game, player or season is refused and writes
      nothing.
  - 2026-10-21: 3 tests. A whole week in the first career (kickoff, Sim to End, the rest
    simulated, a player benched, the week advanced) leaves the second's 16 screen reads and its
    season's rows identical, while the first's screens show its own results; every change aimed at
    the second is refused with nothing written; the kickoff decides only the first career's 15 other
    games. Sabotages, each failing the test: `getGames` without its season filter, the leaders read
    on the base season, the player repository on the base roster.
- [x] T025 [US1] Run quickstart §2 (four careers live at once through the spare Supabase's pooler)
      and record here: snaps, errors, deadlocks, p50/p95 (FR-013, SC-002).
  - 2026-10-21, Supavisor 2.9.12 on the spare stack, `POOLER_OPTIONS` read from `database.ts`, one
    pooler connection per career (as separate function instances), the live facade as the site
    calls it, kickoff then `auto` snaps to the final:
    - four careers on four different week-1 games: 606 snaps, p50 30 ms, p95 39 ms, max 252 ms,
      kickoffs 731–823 ms, 0 errors, 0 deadlocks; each career's kickoff started its own 16 games;
    - four careers, two of them on the same team: 601 snaps, p50 31 ms, p95 40 ms, max 325 ms,
      kickoffs 761–765 ms, 0 errors, 0 deadlocks.
      RED-84's four games of the shared season had ended in `deadlock detected`.

**Checkpoint**: US1 complete; the beta's blocker (shared season, deadlock) is gone.

## Phase 4: User Story 2 - The career stays with the player (P2)

**Goal**: the career survives sign-outs and devices; leaving the team archives it.

**Independent test**: play to week 3, sign out and in elsewhere: the career's Central at week 3
(spec US2).

- [x] T026 [US2] `leaveTeam` ends the active career through `endCareer`
      (`packages/website/game/server/actions/me/leaveTeam.ts`), keeping its rows (FR-010); choosing a
      franchise afterwards starts a new one at week 1. Tests in `leaveTeam.test.ts`.
- [x] T027 [US2] Entry and screens follow the career: `app/play/page.tsx` sends a player with a
      career to the Central and one without to `/play/franchise`; the shell's team
      (`playerGameShell.tsx`) is the career's. Tests: a returning player lands on the career's week
      and results; a player whose career ended goes to the franchise screen.

**Checkpoint**: US1 and US2 work together.

## Phase 5: User Story 3 - The database holds many careers (P3)

**Goal**: a career's season stays under 10 MB (SC-004).

**Independent test**: a whole regular season in one career, then its size (spec US3).

- [x] T028 [US3] Add `removeOtherGamesPlays(db, seasonId, weekNumber, teamId)` in
      `packages/league/src/services/season/removeOtherGamesPlays.ts` and call it from
      `advanceSeasonWeek.ts` after the reveal, the force-complete step and the recalculation, for a
      career's season only (research D7). Tests: the week's other games have no `plays` or
      `decided_plays`; the career's own game keeps its plays; the base season keeps everything.
- [x] T029 [US3] FR-015's test in `packages/website/game/server/data/standings/standingsAfterCleanup.test.ts`:
      a whole week simulated in a career; standings (with tiebreakers), rankings, team comparison,
      team stats and leaders read before and after the advance's cleanup are equal.
- [x] T030 [P] [US3] A team's game history shows a past game without plays by its score only, no
      red "No plays" and no empty play list
      (`packages/website/game/components/standings/teamStatistics.tsx`). Test in its test file.
- [x] T031 [US3] Run quickstart §3 (a whole regular season in one career) and record the space per
      table and in all here (SC-004).
  - 2026-10-21, spare stack, directly: one career (Bengals) played all 16 weeks, each week its
    live game to the final and the week advanced, in 53 s. Its rows: games 256 (63 KB), plays 2,631
    (675 KB, only its own 16 games), decided plays 0, live games 16 (25 KB), team game stats 512
    (120 KB), team stats 32 (5 KB), player stats 576 (125 KB), career roster 2,536 (270 KB): 1.25 MB
    of row data, under the 10 MB of SC-004 with room for indexes. No play left of another team's
    game.

## Phase 6: Polish and cross-cutting

- [x] T032 FR-014: the PGlite stub's `auth.uid()` reads the session's user id from the request
      settings as Supabase does (`packages/database/src/testing/supabasePlatformStubs.ts`), and a test
      as the `authenticated` role reads `users` and sees only its own row
      (`packages/database/src/schema/usersPolicy.test.ts`); it fails before T004's policy drop.
- [x] T033 [P] The Express compiles and its suite stays green on the base season
      (`yarn workspace @endzone/backend test`), changing only the calls whose league signatures
      changed (base scope).
- [x] T036 FR-016: Rankings breaks a tie on win percentage and point differential by points scored,
      then by team (`packages/league/src/services/stats/teamStatsService.ts`); test in
      `teamStatsService.test.ts` reads three level teams in three orders. `standingsAfterCleanup.test.ts`
      compares Rankings as shown again.
  - 2026-10-21: before the fix the test read the level teams in the order given; after, the same
    order every time.
- [x] T037 FR-010: choosing another franchise with an active career archives it and starts a new
      one in one transaction (`packages/league/src/services/career/chooseCareerTeam.ts`, called by
      `chooseTeam`); the career's own team again keeps it. Found by OpenQodex review
      `20261022-022252-bf3d587456e3`: the profile's Change franchise link reached `chooseTeam` with
      the career still active, and every change failed. Tests in `chooseTeam.test.ts` fail on the
      refusing version.
- [x] T038 FR-011: the advance's cleanup takes every finished week up to the one advancing, not only
      that week (`removeOtherGamesPlays.ts`). Found in T034: a player who leaves a finished week from
      its final screen sees the next week on the Central (the week comes from the games) without the
      stored week advancing, so that week's other games kept 2,678 plays and 2,514 decided plays. Test
      in `standingsAfterCleanup.test.ts` fails on the one-week version.
- [x] T039 FR-016: a team's roster (`DrizzlePlayerRepository.findByTeam`) and tied stats leaders
      (`getTopStatLeaders`) in name order. Found in T034: after the first account played, the second's
      roster and Players tab showed the same rows in another order (no data from the other career).
      Tests in `careerPlayerRepository.test.ts` and `careerLeaders.test.ts` fail without the order.
- [x] T034 Run quickstart §1 with the owner's dev server from this worktree (two accounts, the same
      franchise, leave and choose again) and record it here.
  - 2026-10-22, the owner's dev server from this worktree, after `yarn db:reset` and the `game`
    flag turned on locally; headless, two local accounts (the local account, A, and a second one
    made through the local auth admin, B):
    - A chose the Bengals: the Central at week 1 about 2 s later (SC-003); B chose the Bengals too;
    - A played week 1 (coin toss, kickoff, FAST SIM to a 24–22 final) and week 2 (to the final,
      Continue to Next Week): A at week 3, only its own two games' 320 plays left, no other game's
      plays or decided plays (this found T038); B's Central, schedule, standings, rankings, players,
      game records and roster then read again: same data, two of them in another order (this found
      T039);
    - B opened A's week-1 game address: the not-found page;
    - A changed franchise from the profile's Change Team to the Bills: the Bengals career ended
      with its 32 games, a new one at week 1 (T037's path);
    - with T039 in, B's seven screens read before and after A played and advanced another week:
      identical.
- [x] T035 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier
--check .`; OpenQodex review; push and open the PR `RED-11: Uma carreira por usuário`; `yarn
ci:local` on its head. After the merge, the owner deploys with the `game` flag off until they
      have checked their own career; then `/finish-issue RED-11`.
  - Done (recorded 2026-10-22 on RED-85's branch): OpenQodex review
    `20261022-025523-d1883d785f93` with no findings, PR #50 with `local-ci` green on 5545d4cb,
    merged as baa74b17 at 11:46 UTC and deployed by the owner (website-qr9770vgx);
    `/finish-issue RED-11` deleted the issue and removed the worktree and branch.

## Dependencies

- T001, T002: any time.
- T003 → T004 → (T005, T006, T008 in parallel) → T007 → T009 → T010 → T011.
- US1: T012, T013, T014 in parallel after T011; T015 after T012; T016–T018 after T009; T019 after
  T007; T020 after T010 and T013; T021, T022 after T010 and T012; T023 after T016; T024 after
  T012–T023; T025 after T024.
- US2: T026 after T019; T027 after T009.
- US3: T028 after T023; T029 after T028; T030 any time after T016; T031 after T028.
- Polish: T032 after T004; T033 after T012–T014 and T023; T034 after US1 and US2; T035 last.

## Parallel examples

- After T011: T012 (roster repositories), T013 (worker loaders), T014 (leaders) touch different
  files.
- In US1: T018, T021, T022 once their dependencies are done.
- T030 and T032 alongside the US1 tail.

## Implementation strategy

One pull request (research D11), built in story order: Phase 2, then US1 (the beta's blocker,
checked with four careers through the pooler), then US2 and US3, then the polish. Stop at the US1
checkpoint for a look in the running game with the owner if they want one before US2 and US3.
