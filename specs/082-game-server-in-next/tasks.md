# Tasks: The Game's Server in the Site, the Player from the Session

**Input**: `specs/082-game-server-in-next/` (spec, plan, research D1–D13, data-model,
`contracts/functionMap.md`, quickstart)

**Tests**: required (constitution II, spec FR-015). Write the test first, show it failing, then the
change; record the failure in the **Done** note.

Run everything from `.worktrees/red-82`. Never start the dev servers; the running game is checked
only with the owner's ok, on the stack the owner runs from this worktree. Three pull requests merge
in order (FR-017, research D1); each leaves the game playable, the Express answering what has not
moved. Paths are under `packages/website/` unless they start with `packages/` or `specs/`.

## Phase 1: Setup

- [x] T001 Record RED-81's T024 in `specs/081-stateless-live-game/tasks.md`: PR #41, its CI run
      39046063709 (tests, lint and migrations green; Build Workspaces not started: GitHub Actions
      billing), the squash merge d5cd7220 at 15:58 UTC on 2026-10-17, main's run 39047381260 not
      started (billing; the owner says Vercel publishes the site on its own), Supabase's check on
      main passed (`live_games`, `decided_plays` in the real project), `/finish-issue RED-81` pending
      the owner's yes.

  **Done**: the **Merged** note under T024 in `specs/081-stateless-live-game/tasks.md`; T024 stays
  open until `/finish-issue RED-81`.

---

## Phase 2: Foundational (PR 1; blocks every story)

**Purpose**: the engine and the schema as packages, the site's connection, the verified player, the
action and query conventions.

- [x] T002 Create `packages/engine` (`@endzone/engine`) like `packages/shared`: `package.json` (source
      entry, `exports`), `tsconfig.json`, `vitest.config.ts`; add it to `next.config.ts`
      `transpilePackages`, `packages/backend/src/bundle/bundleServer.ts`'s inline filter, the root
      `tsconfig.json` references, `lint:arch` paths and `.github/workflows/ci.yml`'s test matrix.
- [x] T003 Move the pure core of `packages/backend/src/simulation` into `packages/engine/src`
      (research D2): every folder but `simulationService.ts`, `roster/rosterPreparer.ts` and the
      `simulation.ts` barrel; `ovrModifiers` and `stats/defensiveStatsFromPlay.ts` with it;
      `roster/playerConverter.ts`'s schema type becomes a plain row type; remove
      `matchEngine.ts`'s `options.seasonId` season-stats writes (no caller sets it). Move the 53 pure
      tests and `testUtils/mockData`, imports made relative; re-point every backend importer
      (`simulationService`, `backgroundGameSimulation`, `db/*`, `domains/hub`, `playerOvrAnalysis`,
      tests) and `eslint-legacy-debt.json`'s moved paths. Engine and backend suites green.

  **Done** (T002, T003, commit 3ee69d32): 121 files moved with `git mv` (the engine's sources, 53
  simulation tests plus `ovrModifiers.test.ts`, `testUtils/mockData`), imports rewritten: relative
  inside the engine, `@endzone/engine/<path>` in the backend (the package exports `./*` from
  `src`). `matchEngine`'s season-stats writes and `MatchEngineOptions.seasonId` removed from both
  the function and the class; `convertToSimulationPlayer` takes a `Pick` of `SimulationPlayer`.
  The engine imports nothing from the backend. Engine 54 files, 529 tests; backend 173 files,
  1,079 tests (1,608 together, as at main); six backend tests timed out under load in the full
  run and passed alone. Both typechecks green; ESLint `--fix` only reordered rewritten imports.

- [x] T004 Create `packages/database` (`@endzone/database`) with the Drizzle schema moved from
      `packages/backend/src/db/schema`, `createDatabase(url, options)` and `testing/testDatabase.ts`
      (PGlite from `supabase/migrations`, moved from `packages/backend/src/tests/testDatabase.ts`);
      `packages/backend/drizzle.config.ts` points to the new schema; re-point the backend. Check that
      `yarn db:generate` writes no migration (schema unchanged). Backend suite green.

  **Done**: the schema (with `liveGames.test.ts`) and the PGlite builder moved with `git mv`;
  `createDatabase(url, options)` (postgres-js, `connect_timeout` 5 and the caller's `max`,
  `prepare`, `idle_timeout`) and the `Database` type live in the package; the test database is
  `createTestDatabase(options)` from `@endzone/database/testing/testDatabase`, and the backend's
  `initTestDatabase` stays as a wrapper that makes it the backend's `getDatabase()` (86 suites
  unchanged). `createDatabase.test.ts` failed with the caller's options dropped
  (`expected "spy" to be called with arguments`). `yarn db:generate`: "No schema changes, nothing
  to migrate". Database 2 tests; backend 1,078 (the moved schema test left), seven suites timed
  out at load average 20–30 and passed alone. The schema path also changed in `drizzle.config.ts`,
  `scripts/hooks/pre-commit`, `CLAUDE.md`, `AGENTS.md` and `docs/DATABASE_MIGRATIONS.md`; the
  pre-commit hook's related tests now cover the engine and database workspaces.

- [x] T005 [P] The site's connection `game/server/db/database.ts` (`server-only`, research D4):
      `prepare: false`, `max` 1, short `idle_timeout`, kept on `globalThis` in development, refusing
      a non-local `DATABASE_URL` in development; `drizzle-orm` and `postgres` declared in
      `packages/website/package.json`. Test: the options passed and the refusal.

  **Done**: `getDatabase()` opens `createDatabase(url, { prepare: false, max: 1, idle_timeout: 20 })`
  once and keeps it on `globalThis`; `NODE_ENV=development` refuses a non-local host.
  `database.test.ts` failed with `{ max: 10 }` and the guard off (2 of 4).

- [x] T006 [P] The `server` Vitest project in `vitest.config.ts` (node, `game/server/**`),
      `server-only` aliased to Next's empty module, `next/cache` mocked, the PGlite database from
      `@endzone/database/testing`, a test-player seam over `lib/supabase/server` (research D8).

  **Done**: project `server` (node, `game/server/**/*.test.ts`, `server-only` aliased to
  `next/dist/compiled/server-only/empty.js`); the `game` project excludes `game/server/**`.
  `game/server/testing/`: `serverTestSetup` mocks `next/cache`, `lib/supabase/server`
  (`signInForTest`), `lib/gameAvailability` (`closeGameForTest`) and `game/server/db/database`
  (`openServerTestDatabase`); `signUpForTest` inserts into `auth.users` so the sign-up trigger makes
  the row.

- [x] T007 `game/server/session/verifyPlayer.ts` and `requirePlayer.ts` (research D5): React `cache`,
      the session's claims through `lib/supabase/server.ts`, the player's user row and team, the E2E
      stand-in only with `NEXT_PUBLIC_E2E_AUTH=1` outside production; `requirePlayer` redirects to
      `/play/login` (and `/play/franchise` when asked for a team). Tests: no session, a session, a
      session without a team, the E2E stand-in refused in production.

  **Done**: `verifyPlayer` (React `cache`) reads `getClaims().sub`, then the `users` row's id and
  favorite team; `requirePlayer(returnUrl)` redirects to `/play/login?returnUrl=…`,
  `requireTeamPlayer(returnUrl)` also to `/play/franchise`. The E2E identity moved to
  `game/lib/e2eIdentity.ts`; the browser's mock session now also sets the `e2e-auth-session` cookie
  (cleared on sign-out) and the server stands the E2E user in only with that cookie,
  `NEXT_PUBLIC_E2E_AUTH=1` and `NODE_ENV` not production, so signing out still signs out on the
  server. Five server tests; the production one failed with the `NODE_ENV` check removed;
  `authE2eSession.test.tsx` failed without the cookie (`expected '' to contain
'e2e-auth-session=1'`).

- [x] T008 `game/server/actions/playerAction.ts` and its types (research D6): the flag, the player, the
      Zod input, the change, `refresh()`, the result `{ ok, data } | { ok: false, error }`. Tests:
      each error (`game_closed`, `not_signed_in`, `invalid_input`, `failed`) and a success that
      refreshes.

  **Done**: `playerAction(schema, change)` returns the action body; actions throw `ActionRefusal`
  (`not_allowed`, `stale_snap`) for an expected refusal. Five tests; with the flag check and
  `refresh()` removed, the success and `game_closed` tests failed.

- [x] T009 [US4] `proxy.ts`: a Server Action call (`next-action` header) with the flag off answers a
      plain-text 404 with `x-nextjs-action-not-found: 1` (research D9). Test in `proxy.test.ts`.

  **Done** (T005–T009, commit 047ef1cc): a request with `next-action` and the flag
  off gets a text/plain 404 with `x-nextjs-action-not-found: 1` instead of the not-found rewrite;
  the new test failed on the previous `proxy.ts`.

**Checkpoint**: packages build, the backend and the site suites green, the game unchanged.

---

## Phase 3: User Story 2 - A player only ever acts as themselves (PR 1) 🎯

**Goal**: the player's own data moves to the site from the session (FR-004–FR-007, FR-010).

**Independent Test**: the server tests for each query and action; quickstart "after each pull
request" 2–4 for the shell, the franchise screen and the profile.

- [x] T010 [P] [US2] Queries `game/server/data/me/getMyTeam.ts`, `getProfile.ts`, and
      `game/server/data/league/listFranchises.ts`, `getFranchise.ts`, `getFranchiseRoster.ts`, each
      with a PGlite test (the player's own row; another player's never read).

  **Done**: the league queries return `TeamSummary` / `Franchise` / `FranchiseDetails` /
  `FranchisePlayer` (`game/server/data/league/types.ts`, `logoUrl` left out when null);
  `getProfile` reads the user, the team and the settings row (none until saved: the query writes
  nothing, unlike the Express's `getProfile`). Eight tests; `getProfile`'s failed with the settings
  read not limited to the player (A got B's).

- [x] T011 [P] [US2] Actions `game/server/actions/me/chooseTeam.ts`, `leaveTeam.ts`,
      `updateProfile.ts`, `updateSettings.ts`, `resetTutorial.ts` on `playerAction`, with the shared
      schemas; tests: each acts on the verified player only (called while signed in as A with B's
      ids, nothing of B's changes: SC-002), refuses without a session.

  **Done**: inputs from `@endzone/shared/schemas` (`teamSchema.shape.id`, `updateUserSchema`
  with the table's 20-character username cap, `userSettingsSchema`); an unknown team or a taken
  username answers `invalid_input` with a message (`ActionFailure.message`); a null email leaves
  the email as it is (the column is not null); `updateSettings` upserts the settings row.
  Fourteen tests, each calling as A with B's id in the input and comparing B's rows before and
  after; `chooseTeam`'s failed with the update not limited to the player.

- [x] T012 [US2] `app/play/layout.tsx` reads the player's team (`me/getMyTeam`) and hands it to the
      shell; `game/lib/franchise.tsx` takes it as initial data and calls `me/chooseTeam` /
      `me/leaveTeam`; `game/lib/auth.tsx` drops `syncUserToBackend` (FR-006); screen tests without
      Express mocks.

  **Done**: `PlayerGameShell` (server, inside the layout's `Suspense`) hands `GameShell` the
  team it read for the player. `FranchiseProvider` starts from it, follows it when the page is
  rendered again, and saves through `chooseTeam` / `leaveTeam` (a refusal throws, so the
  franchise screen does not go on to the Central). `auth.tsx` no longer calls `POST /users/sync`.
  The sign-in and sign-up screens enter the game with a full page load (`navigation/loadPage`):
  a client navigation keeps the layout rendered without a session. Found in the running game: a
  `router.refresh()` fired at sign-in, before the screen's `push`, held that navigation forever
  (Next 16.1.1 discards the refresh and never settles the transition it left pending), so the
  page stayed on the sign-in; with the full load, sign-in to `/play/profile` lands there. Tests:
  `franchise.test.tsx` (5), `playerGameShell.test.tsx` (2), the login and sign-up tests assert
  `loadPage`; the `server-only` alias now covers every Vitest project, since screens import the
  actions.

- [x] T013 [P] [US2] `app/play/franchise/page.tsx` reads the franchises and passes them to
      `franchiseScreen`; the team modal reads through `league/getFranchise` and
      `league/getFranchiseRoster`; the redirect for a player who has a team moves to the page.

  **Done**: the modal's team is part of the address (`?team=`, kept with `?change=true`): a card
  opens the modal at once and replaces the address in a transition, and the page reads
  `getFranchise` + `getFranchiseRoster` for it (an unknown team opens nothing). The screen lost
  its fetches and its loading, error and sign-in cards (523 → 317 lines). `page.test.tsx` (4)
  covers the sign-in and Central redirects and the props; `franchiseScreen.test.tsx` (7) has no
  msw.

- [x] T014 [P] [US2] `app/play/profile/page.tsx` reads the profile; `profileScreen` saves through
      `me/updateProfile`, `me/updateSettings`, resets the tutorial through `me/resetTutorial`; the
      create-on-404 (`POST /users`) goes.

  **Done**: the screen takes `profile`, saves through the actions and shows a refusal's message
  (a taken username); its fetch, sync-or-create, loading and sign-in cards went (926 → 630
  lines). `onboarding.tsx`'s `resetTutorial` calls `me/resetTutorial`. Tests: `page.test.tsx`
  (2), `profileScreen.test.tsx` (7), the two onboarding reset tests moved to the action mock.

- [x] T015 [US2] Pages that need a session redirect on the server (`requirePlayer`); the client guards
      stay only for screens not yet moved. Test the redirect digests.

  **Done** (T012–T015, commit e9135999): `/play` decides on the server
  (sign-in, franchise or Central) and `entryScreen` went; `franchise` and `profile` redirect
  themselves, so `GameSessionGuard` lets them through. Tests assert the `NEXT_REDIRECT` digests
  (`app/play/page.test.tsx` and the two pages). Website suite: 203 files, 1,454 tests;
  typecheck green.

- [x] T016 PR 1 gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; file
      sizes; every hunk maps to a task; the running game with the owner (quickstart "after each pull
      request"); OpenQodex review; push; PR `RED-82: ... (1/3)`; CI; the owner merges.

  **Progress**: (2026-10-17) `yarn test` green (backend 1,078, database 2, engine 529, shared 937,
  website 1,454), `yarn typecheck`, `yarn lint`, `yarn prettier --check .` (after the CI matrix
  went to a block list) and `yarn lint:arch` (1,498 modules, no violation). New files are within
  the size limits; the legacy screens over them only shrank (profile 926 → 630, franchise
  523 → 309). The running game, on the owner's stack from this worktree, driven headless:
  `/play/profile` without a session went to `/play/login?returnUrl=%2Fplay%2Fprofile`; signing in
  landed on the profile (after the fix in T012's note); saving a display name went through a
  Server Action (`POST /play/profile`) to the `users` row and was put back; saving the settings
  created the account's `user_settings` row (system, normal); Change Team opened the Browns from
  `?change=true&team=team-cle` with stadium and roster; choosing the Bengals again saved through
  `POST /play/franchise?…` and landed on the Bengals' Central. 0 requests to `:3001` from the
  franchise and profile screens. With the `game` flag off for 17 s, `/play/profile` answered 404
  and a `next-action` POST 404 with `x-nextjs-action-not-found: 1`; the flag is back on. The
  Radix "`DialogContent` requires a `DialogTitle`" error while the team modal loads is the one
  RED-81 already noted, unrelated.
  OpenQodex review `20261017-232141-d4684d84783e` (449 files against origin/main): passed, no
  findings. Pushed with the owner's "sim" (the pre-push suite and `lint:arch` green) and opened as
  PR #42. Its CI run 39079786999 did not start: GitHub Actions billing. The Build Workspaces job was
  dropped at the owner's request, and the owner merged PR #42 as f16d66f0 at 23:54 UTC on
  2026-10-17 without it. Then the owner put it back: the Vercel project is not connected to Git, so
  Publish site, which waits for it, is how the site goes out. PR #43 restored it (merged as
  8dcbbc8b at 00:10 UTC on 2026-10-18).

  The owner will not fix the Actions billing (2026-10-18): `yarn ci:local` (`scripts/ciLocal.sh`)
  runs every CI job on a clean copy of a pushed commit and posts its `local-ci` status, and
  `yarn deploy:website` accepts a green `local-ci` on main's commit or on the merged PR's head with
  the same tree in place of the Actions jobs (the Supabase check still required). The owner merges
  and publishes by hand. Its own pull request; its first run, on #42's head `11f6310d` (main's
  files at the time), passed every step and posted `local-ci: success`.

  **Done**: PR #42 merged as f16d66f0 (2026-10-17 23:54 UTC), #43 as 8dcbbc8b (2026-10-18 00:10
  UTC), #44 (`yarn ci:local`, its own `local-ci` green) as fff58a01 (2026-10-18 20:38 UTC). No
  Actions run started (billing); the owner publishes by hand later. Recorded on PR 2's branch.

**Checkpoint**: the shell, franchise and profile run from the site; the rest still calls the Express.

---

## Phase 4: User Story 1 - The game plays with the site alone: the league screens (PR 2)

**Goal**: the Central, roster, schedule, standings, the advance and the development tools move
(FR-001–FR-003, FR-011, FR-018).

**Independent Test**: quickstart "after each pull request" for these screens; the server tests.

- [x] T030 [US1] Create `packages/league` (`@endzone/league`, research D14) like `packages/engine`
      and move into it, with their tests, the backend's repositories, `domains/hub`,
      `domains/standings`, `domains/season`, the hub snapshot, season, schedule generator, roster,
      stats, OVR analysis, player development, player stats tracker and game finalization services,
      `revealWeekGames` / `revealWeekToEnd`, the instant game's database part of
      `simulationService`, and the error classes of `middleware/errorHandler.ts`. Functions that
      read the global database take a `db`; the backend passes `getDatabase()`. Register the
      package as T002 did. League and backend suites green; the Express answers as before.

  **Done**: 107 files moved with `git mv` (70 sources, every repository, 36 test files, the playoff
  fixtures); the 4 tests that read the global database at run time stay in the backend.
  `loadHubSnapshot`, `resolveCurrentSeasonId`, `finalizeGame`, the stats tracker's and the
  development service's database methods take a `db`; the backend passes `requireDatabase()` (new
  in `db/connection.ts`, the old "Database not initialized" error). `ApiError` and its factories
  live in `league/src/errors/apiError.ts`; `middleware/errorHandler.ts` re-exports them, so its 27
  importers did not change. `simulationService` stays for T019. League 36 files, 271 tests
  (`clearMocks`, as the backend's setup did); backend 136 files, 807 tests (1,078 together, as
  before); `lint:arch` clean; the backend bundle builds.

  **PR 2 progress (Central, 2026-10-18)**: shared in the league and called by the routes:
  `advanceSeasonWeek`, `createSeason`, `generateSeasonSchedule`, `resetSeason`, the instant game
  (`instantGame/*`) and `recalculateSeasonStats`. Site: `hub/getHub`; actions
  `games/simulateGame` (no page refresh: the advance's last step refreshes), `season/advanceWeek`,
  `season/createSeason` and `season/resetSeason` (both refused in production,
  `developmentToolsEnabled`); `playerAction` turns the league's 4xx `ApiError` into a refusal with
  its message. The four career pages read the hub on the server and hand it to `CareerProvider`
  through `CareerHub` (`hubApi` removed); the Central advances with the week's games from the hub
  (a live game still reads them from the Express until PR 3), and hides Start season, Reset
  Season and the Development Tools box in production, keeping Change Team. Server tests 11 (the
  production refusal failed with the switch forced on); website 206 files, 1,452 tests.

  **PR 2 progress (roster, 2026-10-18)**: `roster/getRoster` groups and counts with the league's
  roster service (`createRosterService` in the league) and hands the screen the table's rows;
  actions `roster/setPlayerStatus` and `roster/readPlayerDevelopment` act only on a player of the
  player's own team (`teamPlayerRow`, another team's player is refused unchanged). The roster page
  reads hub and roster on the server; the screen moves a player through the action (a refusal keeps
  the player's window open with the server's reason) and Refresh reads the page again. The player
  window reads its OVR analysis, development and potential through the action. The refusal and
  Refresh tests failed with the screen's change taken out.

  **PR 2 progress (schedule, 2026-10-18)**: queries `season/getCurrentSeason` (the week from the
  games' statuses, as the route did), `schedule/getWeek`, `season/getPlayoffSeeding` and
  `season/getPlayoffBracket` (teams and stadium in one joined read, `readScheduleGames`, instead
  of three reads a game); action `season/generatePlayoffs` (refused in production;
  `createPlayoffService` in the league). The schedule page reads season, week (`?week=`, else the
  current week), seeding and bracket on the server; the week selector changes the address, Start
  New Season calls `season/createSeason`, and Start New Season and Generate Playoff Bracket are
  hidden in production. The view's refetch on focus and on coming back from another screen is
  gone: the page is read on the server at each visit. As before, the schedule screen gives the
  bracket no season id, so Generate Playoff Bracket does not show there. The week, production and
  current week tests failed with the change taken out.

  **PR 2 progress (standings, 2026-10-18)**: queries `standings/getStandings`, `getRankings`,
  `getGames`, `getTeamStats`, `getTeamGames` (play counts in one grouped read), `compareTeams`,
  `games/getPlays`, `stats/getLeaders`; the leaders' "your team's player" moved from the stats
  controller to the league (`findTeamPlayerLeaders`, the controller keeps the user lookup).
  `getPlayerStats` is not written: the Players tab never showed that list (functionMap). The page
  reads only the open tab (`readStandingsTab`), from the link's `standingsSearchParams` (nuqs
  `createLoader`, the same parsers the screen uses): `tab`, `teamId` and its open `game`, the
  games' `status`, `week` (none: the current week; `all`) and `offset`, and `team1`/`team2`. Those
  keys change the link with `shallow: false`, so the page is read again; the conference filter and
  the leaders' category stay in the browser. The week is no longer written into the link when it
  names none. The re-read, current week and plays tests failed with the change taken out.

- [x] T017 [P] [US1] Queries `game/server/data/hub/getHub.ts`, `season/getCurrentSeason.ts`,
      `schedule/getWeek.ts`, `season/getPlayoffSeeding.ts`, `season/getPlayoffBracket.ts`,
      `roster/getRoster.ts` (the player's team), with tests.
- [x] T018 [P] [US1] Queries under `game/server/data/standings/` (`getStandings`, `getRankings`,
      `getPlayerStats`, `getGames`, `getTeamStats`, `getTeamGames`, `compareTeams`),
      `games/getPlays.ts`, `stats/getLeaders.ts`, with tests, reading the existing backend
      repositories' logic for the same answers.
- [x] T019 [P] [US1] Actions `roster/setPlayerStatus.ts` (the player's team only),
      `roster/readPlayerDevelopment.ts` (the OVR analysis the modal shows), `games/simulateGame.ts`
      (the instant game's database part moved from `simulationService` to the data layer),
      `season/advanceWeek.ts` (RED-81's reveal to the end, then the week closes), with tests.
- [x] T020 [US1] Development tools (FR-018): actions `season/createSeason.ts`, `resetSeason.ts`,
      `generatePlayoffs.ts` answer `not_allowed` in production; the Central's dev tools, the
      schedule's "Create season", the Central's start season and the playoffs' "Generate" hidden
      there. Tests: refused in production, allowed in development.
- [x] T021 [US1] Pages `dashboard`, `roster`, `schedule` (`?week=`), `standings` (`?tab=`, `?team=`,
      `?compare=`, `?page=`) read on the server and pass props; `careerProvider` takes the hub from
      the page; `useAdvanceToNextWeek` calls `games/simulateGame` and `season/advanceWeek`; the
      screens' msw Express mocks replaced by props and action mocks.

  **Done** (T017–T021; commits df58ba2a Central, d935e6ff roster, a5197929 schedule, b588a92f
  standings; the progress notes above say what each did): every query and action with PGlite
  tests on the migrations, each screen's tests on props and mocked actions. Differences from the
  task text: the standings link keeps the screen's `teamId` key and uses `team1`/`team2`,
  `offset` and `game` for the comparison, the games' page and the open game; `getPlayerStats` is
  not written (the Players tab never showed it, functionMap); the advance started from a live
  game still reads that game's week from the Express (PR 3). Website 221 files and
  1,482 tests, league 271, backend 807 green at b588a92f.

- [x] T022 PR 2 gates, as T016; PR `RED-82: ... (2/3)`.

  **Progress**: (2026-10-18) at 8f8fa8c5, `yarn test` green (backend 807, database 2, engine 529,
  league 271, shared 937, website 1,482), `yarn typecheck`, `yarn lint`, `yarn lint:arch` (1,583
  modules, no violation) and `yarn prettier --check .` (without the git-ignored `.openqodex/`
  reports). New files are within the size limits except `findTeamPlayerLeaders.ts` (286 lines,
  moved as it was; the stats controller went from 487 to 228); the screens changed only shrank.
  OpenQodex review `20261018-221257-9e045d10f1e3`: passed, no findings.
  The running game, on the owner's stack from this worktree, driven headless as the local account
  (Bengals, week 4, three weeks played): the Central first answered 500. Next's compiler (SWC)
  refused `scheduleHelper.ts`'s swap `[array[i]!, array[j]!] = …` ("Not a pattern"), code moved
  from the backend that Vitest's esbuild and `tsc` accept; it is now a swap through a variable,
  and `packages/website/transpilePackages.test.ts` parses every source of the packages Next
  compiles from source with Next's own compiler (it failed with "Not a pattern" on the old line).
  Then: the Central; the roster (73 players and counts), a player's OVR analysis, development and
  potential, Bench Player saved through `POST /play/roster` (the `players` row inactive, the
  counts 53/1) and Activate put it back; the schedule's week 4 and `?week=3` (finals), the AFC and
  NFC seeding; the standings' five tabs, each read on the server (`?tab=…&_rsc`), the games of the
  current week by default, `?week=3` and its second page (`offset=10`, 11–16), the Bengals' numbers
  and game history with play counts, a game's plays through `?game=`, CIN against HOU (0–1, the
  week 1 15–16), the passing leaders. 0 requests to `:3001` and no console error. Not run: the
  week's advance and the season tools, which change the local league.

  **Done**: the OpenQodex review of the last change found a negative `offset` from the link reaching
  the query (Postgres refuses it); `readStandingsTab` reads from 0 and its test failed with "OFFSET
  must not be negative" without that (fae458f5). Review `20261018-232526-d492bc376c16` passed with
  no findings. Pushed with the owner's "sim" (the pre-push suite green) and opened as PR #45;
  `yarn ci:local` posted `local-ci: success` on fae458f5. The owner merged it as 36940c70 at 23:36
  UTC on 2026-10-18. Recorded on PR 3's branch.

**Checkpoint**: only the live game calls the Express.

---

## Phase 5: User Story 3 - The live game runs on the site, through deploys (PR 3)

**Goal**: FR-008, FR-009; the last calls leave (FR-001).

**Independent Test**: the two-copies test, the stale-page test, quickstart "after pull request 3".

- [x] T023 [US3] Split the facade (research D11): the rules and the pure pieces to
      `packages/engine/src/liveGame/`, the store, the worker's loading, the sink's flush, the week's
      decision and reveal and the scoreboard to `game/server/liveGame/`; RED-81's tests move with
      them and pass unchanged; the Express's routes call the moved code until RED-32.
- [x] T024 [P] [US3] `game/server/data/games/getGamePage.ts` (the game, teams, records, the saved
      live state or the final's details, the week's games) and actions `games/kickoff.ts`,
      `games/playSnap.ts`, `games/finishGame.ts`, `games/readLiveState.ts` (a game of the player's
      team only, RED-81's `nextSnap` and `stale_snap`), with tests, including two server instances
      alternating snaps of one game = one play-by-play (SC-003).
- [x] T025 [US3] `app/play/game/[gameId]/page.tsx` reads `games/getGamePage`; `liveGameScreen`,
      `loadGameInitialization`, `openingKickoff`, `executeBackendPlay`, `finishLiveGame`,
      `readLiveGame` call the actions; their `fetch` stubs replaced.
- [x] T026 [US3] The reload after a deploy (research D12): one client helper around the game's action
      calls catches `unstable_isUnrecognizedActionError` and reloads once (`sessionStorage` guard).
      Test: an unrecognized action reloads once, a second one does not loop.
- [x] T027 [US1] Nothing calls the Express: `env.apiUrl` and `NEXT_PUBLIC_API_URL` leave the site;
      `API_BASE_URL` in `@endzone/shared` stays only for the Express and the E2E helpers; the game
      `msw` handlers on `:3001` go. Test: no module of the site references the Express address.

  **Done** (T023–T027; commits 0dcec38b, ac93d227): the live game's pipeline (the facade, the store,
  the sink, the week's decision and scoreboard, the play rules and their pure pieces, 51 files) and
  the box score loader moved to `@endzone/league` with `git mv`, the facade taking the `db` its
  caller passes (research D11's update: the league, not `game/server/` or the engine, so the Express
  shares it until RED-32). The Express's proxy builds the facade on the database it has, again when
  that changes (its tests open one per file). RED-81's 13 unit tests moved; its 35 database tests stay
  in the backend through the Express's test database and controllers, reaching the moved code; league
  390, backend 688 green. The site: `games/getGamePage` (both teams with their records, the stadium,
  the week of the game, the saved situation or the final's box score; another team's game is a 404),
  actions `games/kickoff`, `playSnap`, `finishGame` (with the box score), `readLiveState`, each on a
  game of the player's team, none refreshing the page; a stale snap answers `stale_snap` with the
  game's snap, a finished game `game_over`. The screen keeps the page's objects it opened with (the
  week's advance after the game refreshes the page). `callGameAction` reloads once on
  `unstable_isUnrecognizedActionError`, guarded in `sessionStorage`. The post-game advance closes the
  game's week with none to play (the kickoff decided them), so nothing reads `/games/:id` or the
  week. `env.apiUrl`, `NEXT_PUBLIC_API_URL`, the unused onboarding calls (`completeStep`,
  `completeTutorial`, `refreshOnboarding`, no caller since the tutorial is off), `ovrService`'s
  fetches, `loadGameInitialization`, `loadFinishedGame` and the msw handlers on `:3001` are gone
  (msw stays, with no handler, failing any request a test does not serve);
  `game/noExpressAddress.test.ts` keeps it so. Tests: actions over several instances of one game (one
  play-by-play, a retried snap answered without playing, an old snap refused with the game's snap),
  finish, refusals; the page read in each state; the screen keeping its objects; the reload once and
  not twice. Each failed with its change taken out. Website 225 files, 1,474 tests.

---

## Phase 6: User Story 5 - Ready for production (PR 3)

- [x] T028 [US5] The measurement against the site (research D13), recorded in the spec next to
      RED-81's (FR-016, SC-006); the owner's steps in `quickstart.md` checked.

  **Progress** (2026-10-19): `yarn workspace @endzone/website run measure:live-game <gameId>` signs
  in the local account the way the site's login does, opens `/play/game/<gameId>`, reads the
  `kickoff`, `playSnap` and `finishGame` ids from the dev server's action manifest and plays the
  whole game through them over HTTP, timing each call; `readActionAnswer` has its tests. Sign-in and
  the id lookup checked against the local stack. Run on 2026-10-20 against the dev server from
  this checkout (game `303ce614`, Lions–Bengals, week 8, final 23–20, 180 plays saved): 165 snaps,
  median 44 ms, 95th percentile 94 ms, 165 of 165 under 1 second; recorded in the spec. The site
  now declares `tsx`, which the script runs on.

- [x] T031 [US3] FR-019: `games/currentWeekGame` refuses the kickoff, a snap and the finish on a game
      outside the season's current week (`findCurrentWeek`, as the Central); a finished game goes on
      to the pipeline's `game_over`. Test: the team's week 2 game refused on all three, no play saved,
      still scheduled.

  **Done** (2026-10-20): the new test failed with the refusal taken out, and the finish test failed
  with the finished game's exception taken out (its snap answered `not_allowed`, not `game_over`). On
  the dev server, the measurement on the week 4 game with the season at week 3 answered
  `not_allowed That game is not this week's`, no play saved.

- [x] T032 [P] [US2] FR-020: `standings/teamGameResult` labels a team's game: scheduled or
      postponed with no score, `7-3 Live` while played, `17-22 L` when final; the history row and
      the game window's title use it. Test: each status.

  **Done** (2026-10-20): with the old logic the test read `0-0 T` for the scheduled and postponed
  games and `7-3 W` for the live one. On the dev server, the Bengals' history read `17-22 L`,
  `27-19 W`, then `Scheduled` from week 3.

- [x] T029 PR 3 gates, as T016, with quickstart "after pull request 3" (the Express stopped, a deploy
      mid-game); PR `RED-82: ... (3/3)`; after the merge, main's run and `/finish-issue RED-82`.

  **Progress** (2026-10-20): `yarn test` green (website 226 files, 1,477 tests), `yarn typecheck`,
  `yarn lint`, `yarn lint:arch`; `yarn prettier --check .` flags only the local, untracked
  `.openqodex/reviews/`. OpenQodex review `20261020-023219-95e30a8bf4cb`: passed, no findings. The
  running game, on the owner's dev server from this worktree after `yarn db:reset`, driven headless:
  sign-in, choosing the Bengals, the Central at week 1, the roster and a player (details and OVR
  analysis), the schedule, the standings and a shared address
  (`?tab=games&status=scheduled&teamId=team-cin`), then the week 1 game from the coin toss to the
  final (17–22, 160 plays saved, the 4th down decisions answered in the pause modal), Continue to
  Next Week and the Central at week 2. 364 browser requests, all to `localhost:3000` or the local
  Supabase's auth, none to `:3001`, and the Next process held no connection to `:3001`; the Express
  stayed running (the owner's process). A deploy mid-game, simulated: in the week 2 game, after 17
  plays, one action call was sent with an action id the server does not know (what a page opened
  before a deploy sends); the page reloaded once (`game:reloaded-for-deploy` in `sessionStorage`),
  reopened at the same situation (2nd & 6 at the 82) and the next snap played on from it, no play
  lost or repeated; FAST SIM then finished it (19–27, 164 plays, the week's 16 games final). A real
  rebuild mid-game is left to the owner (quickstart step 3).

  **Done** (recorded 2026-10-21 on RED-11's branch): PR #46 merged as cff49adb on 2026-10-20 at
  19:21 UTC, with `local-ci` green on a1efd8a9 (GitHub Actions still blocked by billing).
  `/finish-issue RED-82` deleted the issue from Linear and removed `.worktrees/red-82` and its local
  branch. Still open from the quickstart: a real rebuild mid-game and a run with the Express
  stopped.

---

## Dependencies & Execution Order

- T001 first. T002 → T003; T004 before T005–T008 (the schema and the test database); T006 before
  every server test; T007 before T008; T009 independent of T010+.
- PR 1: T010–T015 after Phase 2; T016 last. PR 2 (T030, T017–T022) after PR 1 merges; T030
  before T017–T020. PR 3 (T023–T029)
  after PR 2 merges; T023 before T024–T026; T027 after T025.

### Parallel opportunities

- T005 with T006; T010 with T011; T013 with T014; T017, T018 and T019 together; T024 with T026.

## Implementation Strategy

PR 1 is the MVP of the move: the packages, the connection, the session and the player's own data,
which already closes RED-53 for the user routes. PR 2 moves every league screen, PR 3 the live game,
after which the Express answers no screen. Checkpoint with the owner at the end of each pull request.
