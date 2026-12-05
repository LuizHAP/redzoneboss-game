---
description: 'Task list for RED-143: playable demo match with no sign-up (1 quarter against the AI)'
---

# Tasks: Playable Demo Match With No Sign-up (1 Quarter Against the AI)

**Input**: Design documents from `specs/143-demo-match/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II, FR-025). Each test is written first and seen failing before
its code. The revert check in `quickstart.md` section 2 proves each one fails with the behaviour
removed; its results go in "Evidence" at the end of this file, per user story.

**Organization**: a Foundational phase for the engine step, the teams, the quarter rule and the
flag (every story needs them), then the user stories in the spec's priority order, then the polish.
Paths are from the repository root; `W/` stands for `packages/website/`, `G/` for
`packages/website/game/`, `L/` for `packages/league/src/services/`, `T/` for
`packages/tools/src/`. Test commands: `yarn workspace @endzone/league run test <path>`,
`yarn workspace @endzone/website run test <path>`, `yarn workspace @endzone/tools run test <path>`.
League and tools paths are relative to those workspaces' `src/`. Browser tests mock
`@/lib/analytics/trackEvent`. The demo screen's tests mock the four demo actions with
`G/__tests__/mocks/demoServer/demoServer.ts` (T033) as the live game's tests mock theirs. Server
tests run on PGlite with no sign-in unless the task says otherwise. Add no comment that narrates a
task or cites an FR or task ID; a comment is only for a non-obvious why. Never start the site's dev
server; a test that runs under a timeout starts in its own process group (see Polish T074).

Do not touch the engine package, `playSnap.ts`, `kickoff.ts`, `finishGame.ts`, `readLiveState.ts`,
`playerAction.ts`, `gameAvailability.ts`, `proxy.ts`, `useGameEngine.ts`, `useLiveGameBroadcast.ts`,
the guided game's code, `lib/rateLimit.ts`, `existingDashboards.test.ts` or its snapshot, the site's
home, header or sitemap, and no existing migration.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree and a known baseline before any code changes

- [ ] T001 In `.worktrees/red-143`, check that `node_modules/@endzone/engine` exists (otherwise `export GITHUB_PACKAGES_TOKEN=$(gh auth token)` and `yarn install`), then run the baseline: `yarn workspace @endzone/league run test src/services/backgroundGameSimulation`, `yarn workspace @endzone/website run test game/lib/gamePlay game/components/liveGameUi game/screens/watchScreen lib/analytics proxy.test.ts admin/server/actions/setFeatureFlag.test.ts app/ranking` and `yarn workspace @endzone/tools run test src/db/guidedGameMigration.test.ts`; record any failure that already exists before going on
- [ ] T002 Update the branch with the newest `origin/main`; check that the newest file in `supabase/migrations/` is older than the timestamp T020 will use (`docs/DATABASE_MIGRATIONS.md`); check that `590e8d0b` and later main commits touch none of the files this list names (`git diff HEAD origin/main --stat`)

**Checkpoint**: baseline known

---

## Phase 2: Foundational

**Purpose**: the quarter rule, the demo's engine step with no database, the two teams, the `demo`
flag and the actions' wrapper. Every story needs them.

**CRITICAL**: no story starts before this phase is done.

### The quarter rule (FR-006)

- [ ] T003 [P] Create `L/backgroundGameSimulation/regulationQuarters.test.ts` (a worker with no field has 4; with `regulationQuarters: 1` has 1) and extend `L/backgroundGameSimulation/overtimePeriods.test.ts`: `endsGameOrPeriod` is true in quarter 1 at 0 seconds with `regulationQuarters: 1`, false in quarter 1 at 1 second, and false in quarter 1 at 0 seconds with no field; `playsAnotherOvertime` is false for a tied game with `regulationQuarters: 1` and true with no field (the existing cases stay). Run them and see them fail
- [ ] T004 Create `L/backgroundGameSimulation/regulationQuarters.ts` (`REGULATION_QUARTERS = 4`, `regulationQuartersOf`); add `regulationQuarters?: number` to `BackgroundGameWorker` in `L/backgroundGameSimulation/types.ts`; make `endsGameOrPeriod` and `playsAnotherOvertime` in `overtimePeriods.ts` read it (add the field to `OvertimeClock`); in `backgroundGameSimulationFacade.ts` read it at the four places of R2 (`playLivePlay` lines 418 and 428, `executeKickoffAfterScore` line 1372, `handleEndOfQuarter` line 1397) and change `playLivePlay`, `playLiveOpeningKickoff`, `seedForChange`, `formatLivePlayResponse` and `formatLiveGameState` from `private` to `protected`; T003 passes and every existing test of `src/services/backgroundGameSimulation` still passes with no snapshot change (depends on T003)

### The teams and the rosters (FR-005)

- [ ] T005 [P] Create `L/demoGame/demoRostersSchema.test.ts`: a `rostersOf(worker)` result of a worker filled by `assignRosters` parses; a key the schema does not know is refused; `Object.keys(demoRostersSchema.shape)` equals `Object.keys(rostersOf(createWorker('x', 'a', 'b', 's', 1)))`. Run it and see it fail
- [ ] T006 Create `L/demoGame/demoRostersSchema.ts` (strict Zod object of `LiveRosters`; the squads and `startingIds` typed as `z.custom` objects like `situationSchema` does); T005 passes (depends on T005)
- [ ] T007 [P] Create `L/demoGame/buildDemoRosters.test.ts` on `createTestDatabase()` (the base season of the migrations): for `team-kc` at home and `team-phi` away it returns rosters whose `homeQB` and `awayQB` are set, whose two squads and the two `...TeamAbbreviation` fields carry `Kansas City` and `KCY`, `Philadelphia` and `PHL`, no `teamLogoUrl`, `drawInjuries` false, `calibration` unset, and which pass `demoRostersSchema`. Run it and see it fail
- [ ] T008 Create `L/demoGame/buildDemoRosters.ts` as in `contracts/demoTeamsFiles.md` (`loadWeekRosters`, the two team rows replaced by city-only copies, `assignRosters` on a `createWorker` worker, `rostersOf`); T007 passes (depends on T004, T006, T007)
- [ ] T009 [P] Create `T/db/demoMatch/buildDemoMatch.test.ts` on `createTestDatabase()`: `homeTeam.id` is `team-kc` and `awayTeam.id` `team-phi`; each team's `name` equals its `city`; abbreviations `KCY` and `PHL`; no `logoUrl`; the stadium is `Heartland Field` with city `Kansas City`; the colors are the database's; no nickname, abbreviation or stadium name of `readRealMarks()` appears in the teams, the stadium or the squads' team fields; each squad has a quarterback in `starters`; the rosters pass `demoRostersSchema`. Run it and see it fail
- [ ] T010 Create `T/db/demoMatch/buildDemoMatch.ts` and `T/db/demoMatch/exportDemoMatch.ts` as in `contracts/demoTeamsFiles.md`; add the `db:demo-match` script to `packages/tools/package.json` and the root `package.json`; add `packages/website/game/server/demo/data/*.json` to `.prettierignore` with the comment line the other generated files carry; run `yarn db:demo-match` and keep `G/server/demo/data/demoTeams.json` and `demoRosters.json`; T009 passes (depends on T008, T009)

### The demo's engine step, with no database (FR-009, FR-010, FR-011, FR-020)

- [ ] T011 [P] Create `L/demoGame/inertDatabase.test.ts`: reading `insert`, `select`, `update` or `transaction` from `inertDatabase()` throws "The demo has no database"; reading `then` and a symbol answers `undefined` (so it can sit in a promise chain). Run it and see it fail
- [ ] T012 Create `L/demoGame/inertDatabase.ts` (a `Proxy` cast once to `Database`, with the one-line reason for the cast); T011 passes (depends on T011)
- [ ] T013 [P] Create `L/demoGame/demoSituationSchema.test.ts`: for every row of `data-model.md` section 2 one value inside and one outside its bound (quarter 2, overtime true, `timeRemaining` 901 and -1, `down` 5, `yardLine` 101, `playCount` 121, a 9 KB `lastHighlight`, 121 `playersWithStats`, a 601-character `lastPlayDescription`); `overtimeState`, `injuries` and `seedVariation` are dropped when sent; a real situation taken from a played demo parses unchanged; `isCompleted: true` parses. Run it and see it fail
- [ ] T014 Create `L/demoGame/demoGameLimits.ts` (`DEMO_MAX_SNAPS = 120`, `DEMO_QUARTER_SNAPS_P99 = 60`, to be replaced by T018), `L/demoGame/demoSituationSchema.ts` and `L/demoGame/types.ts` (the inputs and answers of `contracts/demoActions.md`); T013 passes (depends on T013)
- [ ] T015 [P] Create `L/demoGame/demoGameFacade.test.ts` with rosters from `buildDemoRosters` on `createTestDatabase()` and the facade over `inertDatabase()`: (a) for 20 game ids, `playOpeningKickoff` then `playOneSnap` (`'auto'`) until `gameState.isCompleted` ends in quarter 1 at `0:00`, never in quarter 2, within `DEMO_MAX_SNAPS` snaps; (b) the PGlite database's row count in every public table is the same before and after a whole quarter; (c) the same situation and snap give a deep-equal answer twice, and another snap number gives another play over a sample; (d) a second `playOpeningKickoff` on a kicked-off situation throws "Game has already kicked off"; (e) a completed situation throws "Game is already completed"; (f) `finishQuarter` from the kickoff completes the game with the same final score as playing it snap by snap for the same game id; (g) `finishQuarter` stops after `maxPlays` plays when it is given, and otherwise at `DEMO_MAX_SNAPS` minus the situation's `playCount`. Run it and see it fail
- [ ] T016 Create `L/demoGame/openDemoWorker.ts` (`createWorker`, `applyRosters`, `DEFAULT_CALIBRATION`, `applySituation`, `regulationQuarters = 1`, `sink = createSnapSink`), `L/demoGame/initialDemoSituation.ts` and `L/demoGame/demoGameFacade.ts` (`DemoGameFacade extends BackgroundGameSimulationFacade` over `inertDatabase()`, with `playOpeningKickoff`, `playOneSnap` and `finishQuarter({ gameId, situation, snap, maxPlays? })` as in R1; the answers are those of `contracts/demoActions.md` with `situation: toSituation(worker)`); T015 passes (depends on T004, T008, T012, T014, T015)
- [ ] T017 [P] Create `L/demoGame/demoQuarterEnd.test.ts` over `DemoGameFacade` from a kicked-off situation with 1 second on the clock: (a) for 50 game ids a snap from the 20 completes the game in quarter 1 with `isOvertime` false; (b) a touchdown on the last play: over seeded ids from the 1-yard line (`yardLine` 99, `down` 1, `distance` 1) at least one `play.result` is `touchdown`, and for each such one the follow-ups hold its try (`extra_point` or `two_point_conversion`), no `kickoff` follow-up, the score counts the try, `isCompleted` is true and the quarter is 1; (c) a tie: from 0-0, at least one id ends 0-0, completed, quarter 1, never quarter 5, no overtime; (d) a seeded sample finds a safety on the last play (widen it until it does) and each completes in quarter 1; (e) a four-quarter game is unchanged: over `createTestDatabase()` with the game of `seededLiveGame.test.ts`, `executeLivePlay` reaches quarter 2, 3 and 4 and completes with `gameState.quarter` of 4 or more. Run it and see (a) to (d) fail
- [ ] T018 [P] Create `L/demoGame/demoQuarterLength.test.ts`: 200 seeded demo quarters, the computer calling every play, each counted in snaps (the kickoff and each play); assert `DEMO_QUARTER_SNAPS_P99` is at least the measured 99th percentile and `DEMO_MAX_SNAPS` at least twice it; run it, record the measured minimum, median, 99th percentile and maximum in Evidence, and set `DEMO_QUARTER_SNAPS_P99` and `DEMO_MAX_SNAPS` in `demoGameLimits.ts` to the measured values by the rule of R19 (cap `max(120, ceil(p99 x 2))` rounded to 10); the snap budget of T061 follows from them (depends on T016)

### The `demo` flag and the actions' wrapper (FR-003)

- [ ] T019 [P] Create `T/db/demoFeatureFlagMigration.test.ts` on `initTestDatabase({ seed: false })`: `feature_flags` holds `demo` with `enabled` false and the `game` row is unchanged. Run it and see it fail
- [ ] T020 Create `supabase/migrations/<14-digit timestamp newer than main's newest>_demo_feature_flag.sql`, data only, like `20261025120000_auth_provider_flags.sql` (`INSERT INTO "public"."feature_flags" ("key", "enabled") VALUES ('demo', false) ON CONFLICT ("key") DO NOTHING;` with the one comment line); T019 passes; run `yarn workspace @endzone/tools run db:check-migrations` (depends on T019)
- [ ] T021 [P] Create `W/lib/demoAvailability.test.ts` from `gameAvailability.test.ts` for the `demo` key: on, off, row missing, unreadable, no Supabase, the 15-second cache, `forgetDemoAvailability`. Run it and see it fail
- [ ] T022 Create `W/lib/demoAvailability.ts` (`isDemoOpen`, `forgetDemoAvailability`, as R8); T021 passes (depends on T021)
- [ ] T023 [P] Create `G/server/demo/demoGate.test.ts`: open flag, no session: open and `readSessionUserId` is not called; closed flag, visitor: closed; closed flag, signed-in non-admin: closed; closed flag, admin (`adminForTest`, `signInForTest`): open. Run it and see it fail
- [ ] T024 Create `G/server/testing/testDemoFlag.ts` (`closeDemoForTest`, `reopenDemoForTest`, `testDemoAvailabilityModule` with `isDemoOpen` and `forgetDemoAvailability`) and register it in `G/server/testing/serverTestSetup.ts` (mock and reset after each test, like the game flag); create `G/server/demo/demoGate.ts` and `G/server/demo/demoMessages.ts` (the five constants of `contracts/copy.md`); T023 passes (depends on T022, T023)
- [ ] T025 [P] Create `G/server/actions/demo/demoAction.test.ts` with throwaway actions built by `demoAction`: flag closed answers `game_closed` with `DEMO_CLOSED` and runs nothing; invalid input answers `invalid_input` and runs nothing; a thrown `ActionRefusal` is its failure; "Game is over" is `game_over`; an unexpected error is `failed` and is logged; one `[demo-action]` line per answer, holding no address. Run it and see it fail
- [ ] T026 Create `G/server/actions/demo/demoAction.ts` (the five steps of `contracts/demoActions.md`) and `G/server/demo/demoClientAddress.ts` (R7); T025 passes (depends on T024, T025)

**Checkpoint**: the demo's quarter plays on the server with no database, ends on the clock, the teams
files exist, the flag row exists, and an action can be built that is gated and parsed

---

## Phase 3: User Story 1 - Anyone plays a full quarter with no account (Priority: P1) MVP

**Goal**: `/demo` opens the live game of Kansas City and Philadelphia with no login; the coin toss,
the kickoff, the snaps, the 4th-down decision, Sim to End and the end of the quarter work, with each
snap played by the server from the situation the browser holds and nothing saved.

**Independent Test**: the screen test renders the demo screen with no session and the demo actions
mocked at their modules, plays the kickoff, snaps, a 4th-down decision and the end of the quarter,
and checks that no login, franchise or career is asked for; the server test runs a whole quarter
through the four actions on PGlite and checks it ends on quarter 1's clock with no row written.

### Tests for User Story 1 (write first, see them fail)

- [ ] T027 [P] [US1] Create `G/server/demo/demoRosters.test.ts` (server project): the committed `demoRosters.json` passes `demoRostersSchema`; its keys equal the keys `rostersOf` writes; a worker filled by `applyRosters` from it writes the same JSON back; `demoTeams.json`'s ids and abbreviations equal the rosters' (`KCY`, `PHL`). Run it and see it fail (no `demoTeamsData.ts` and `demoFacade.ts` to read it through)
- [ ] T028 [P] [US1] Create `G/server/actions/demo/demoActions.test.ts` (server project, flag open, no session): through `startDemo`, `demoKickoff`, `demoSnap` a whole quarter ends `isCompleted` in quarter 1; the row count of every public table is the same before and after, and a `QueryCounter` logger on the test database counts 0 statements; a 4th down answered `punt` plays a `punt` and `go_for_it` plays a scrimmage play; `demoFinish` from the kickoff completes the game, `finishedNow` true, `boxScore` null, with the same final score as the snap-by-snap quarter of the same id; the same step twice answers the same; a situation in quarter 2 is `invalid_input` and runs no engine; a completed situation is `game_over`; a second `demoKickoff` is `not_allowed`; `playType: 'run'` is `invalid_input`. Run it and see it fail
- [ ] T029 [P] [US1] Create `G/lib/demoGame/demoGames.test.ts`: `beginDemoGame` registers the game and its returned function ends it; `recordDemoAnswer` replaces the situation and the next snap and appends the plays; `markDemoSimulated` sets `how`; `markDemoFinishedSent` is true once and false after. Run it and see it fail
- [ ] T030 [P] [US1] Create `G/lib/demoGame/askDemoKickoff.test.ts`, `askDemoSnap.test.ts`, `askDemoFinish.test.ts`, `readDemoGame.test.ts` and `savedPlaysOf.test.ts` with the actions mocked: each sends the registry's situation, stores the new one and answers the original action's type with no `situation`; a failure passes through unchanged; `askDemoFinish` marks the game simulated on success; `readDemoGame` builds a `SavedLiveGame` with the plays and calls no action; `savedPlaysOf` maps a play and its follow-ups with the right `teamId`. Run them and see them fail
- [ ] T031 [P] [US1] Extend `G/lib/gamePlay/requestSnap.test.ts`, `openingKickoff.test.ts`, `finishLiveGame.test.ts` and create `G/lib/gamePlay/readLiveGame.test.ts`: for a demo game id the demo adapter is called, the live action (`playSnap`, `kickoff`, `finishGame`, `readLiveState`) is not, and `notePlayActivity`, `noteGameStarted` and `noteGameFinished` are not; for another id the path is today's. Run them and see the demo cases fail
- [ ] T032 [P] [US1] Extend `G/lib/gamePlay/executePlayAsync.test.ts`: an answer with `isCompleted` true in quarter 1 at `0:00` leaves the clock at quarter 1 and 0 seconds with the phase `game_over`; an answer in quarter 1 at `0:00` that is not complete still moves to quarter 2 at 15:00 (a real game's rule). Run it and see the first fail
- [ ] T033 [P] [US1] Create the test double `G/__tests__/mocks/demoServer/demoServer.ts` (and its `types.ts`): stands in for the four demo action modules with a scripted quarter (`vi.mock('@game/server/actions/demo/demoSnap', () => import('@game/__tests__/mocks/demoServer/demoServer'))`, the same for the others), keeps the situation it was sent, answers each step in the shape of `contracts/demoActions.md`, can refuse a step, and records every request; add `G/__tests__/mocks/demoServer/demoServer.test.ts` for its own rules
- [ ] T034 [P] [US1] Create `G/hooks/useDemoStart/useDemoStart.test.ts`: `startDemo` is called once on mount, also under `StrictMode`; the game is registered before the state is `ready`; a refused start is `refused` with the message and registers nothing; an unreachable server is `refused` with `DEMO_INVALID`'s text. Run it and see it fail
- [ ] T035 [P] [US1] Create `G/screens/demoScreen/demoScreen.test.tsx` on the real `LiveGameBroadcast` and the double of T033, with no provider (no `AuthProvider`, `FranchiseProvider`, `CareerProvider` and no session mock): "Preparando a demo..." then the live game with the banner; the coin toss and kickoff run and ask `demoKickoff` with the registry's situation; snaps ask `demoSnap` and the plays show; a 4th down of Kansas City stops the game with the choices and "Punt" sends `playType: 'punt'` and `tacticalDecision: 'punt'`; "coach decides" on lets the server call it; Sim to End asks `demoFinish` and the final shows; the last snap answers `isCompleted` in quarter 1 and the scoreboard keeps Q1 and the final shows the score; a refused start shows `DemoNotice` with the message and mounts no live game; nothing asks for a login or a franchise. Run it and see it fail
- [ ] T036 [P] [US1] Create `W/app/demo/layout.test.tsx` (the shell div, `AccountOriginCapture`, `PostHogProvider`, `PostHogPageView`, `DemoHeader`; none of `GameShell`, `AuthProvider`, `PlaySessionTracker`, `GameLeagueIdentity`) and `W/app/demo/page.test.tsx` (it renders `DemoScreen` with the two teams of the file; its metadata is Portuguese; it renders for a visitor with no session). Run them and see them fail

### Implementation for User Story 1

- [ ] T037 [US1] Create `G/server/demo/demoTeamsData.ts` (`import 'server-only'`, reads `demoTeams.json`, typed as `DemoTeamsFile`) and `G/server/demo/demoFacade.ts` (`import 'server-only'`, parses `demoRosters.json` once with `demoRostersSchema` and answers a `DemoGameFacade` over them); T027 passes (depends on T016, T027)
- [ ] T038 [US1] Create `G/server/actions/demo/startDemo.ts`, `demoKickoff.ts`, `demoSnap.ts` and `demoFinish.ts` with `demoAction`, `liveChange`, the inputs and answers of `contracts/demoActions.md` (no limits yet); T028 passes (depends on T026, T037, T028)
- [ ] T039 [P] [US1] Create `G/lib/demoGame/types.ts`, `demoGames.ts`, `savedPlaysOf.ts`, `askDemoKickoff.ts`, `askDemoSnap.ts`, `askDemoFinish.ts` and `readDemoGame.ts` as in `contracts/demoClientSeam.md`; T029 and T030 pass (depends on T038)
- [ ] T040 [US1] Branch `G/lib/gamePlay/requestSnap.ts`, `openingKickoff.ts`, `finishLiveGame.ts` and `readLiveGame.ts` on `isDemoGame(gameId)` as the table of `contracts/demoClientSeam.md`; add `demo` and `demoSignup` to `G/navigation/gamePaths.ts`; T031 passes and the files' other tests stay green (depends on T039, T031)
- [ ] T041 [US1] In `G/lib/gamePlay/executePlayAsync.ts` line 317 add `&& updatedNewState.phase !== 'game_over'` to the quarter-change condition; T032 passes and the file's other tests stay green (depends on T032)
- [ ] T042 [US1] Create `G/hooks/useDemoStart/useDemoStart.ts`, `G/components/demoHeader/demoHeader.tsx`, `G/screens/demoScreen/demoScreen.tsx`, `types.ts` and `components/demoBanner/demoBanner.tsx`, `components/demoNotice/demoNotice.tsx` as `contracts/demoPage.md` (the screen renders `LiveGameBroadcast` with `guidedGame="done"`, no `demo` prop yet); T034 and T035 pass (depends on T033, T034, T035, T039, T040, T041)
- [ ] T043 [US1] Create `W/app/demo/layout.tsx` and `W/app/demo/page.tsx` (the page renders `DemoScreen` with `readDemoTeams()`; no gate yet, T063 adds it); T036 passes (depends on T036, T037, T042)
- [ ] T044 [P] [US1] Create `G/server/demo/demoServerOnly.test.ts`: every non-test file under `G/lib/demoGame/`, `G/screens/demoScreen/`, `G/components/demoHeader/`, `G/hooks/useDemoStart/` and `W/app/demo/` imports none of `@endzone/league`, `@endzone/engine`, a `.json` file or a module of `@game/server/demo/` (except `demoTeamsData` and `demoGate`, which `W/app/demo/page.tsx` may import); every non-test file directly under `G/server/demo/` starts with `import 'server-only'` (R10); run it and see it pass on the files as built (its revert check is T046) (depends on T043)
- [ ] T045 [US1] Run the story's suites: `yarn workspace @endzone/league run test src/services/demoGame`, `yarn workspace @endzone/website run test game/server/demo game/server/actions/demo game/lib/demoGame game/lib/gamePlay game/hooks/useDemoStart game/screens/demoScreen app/demo`, and fix what fails
- [ ] T046 [US1] Revert check for US1: for every row of `quickstart.md` section 2 under "Quarter and engine step", "Server steps" and "Client and screen", break the behaviour in the source, run its command, see the named test fail with the symptom, restore it and see it pass; record each in Evidence

**Checkpoint**: a visitor plays a whole quarter at `/demo` against the mocked server, and the real
server plays a whole quarter with no row written. The page is open to everyone until T063.

---

## Phase 4: User Story 2 - The demo ends with an invite to sign up that leads to the guided first game (Priority: P2)

**Goal**: at the end of the quarter the final shows the score and "Criar conta para continuar" with a
button to `/play/signup?utm_source=demo` and a secondary "Jogar de novo"; the real final's advance
button is gone.

**Independent Test**: the screen test plays the quarter's end and checks the invite text, the
button's address, that "Continue to Next Week" and the advance-week action are absent, and that
"Jogar de novo" starts another demo; the server test checks that an account created after a demo has
`guided_game` `due`.

### Tests for User Story 2 (write first, see them fail)

- [ ] T047 [P] [US2] Extend `G/components/liveGameUi/gameFinalModal/gameFinalModal.test.tsx`: with `actions` the modal renders them in place of the Continue button and shows no Continue button; without `actions` it renders its button and label as today. Run it and see the first fail
- [ ] T048 [P] [US2] Extend `G/components/liveGameUi/liveGameBroadcast.test.tsx`: with `demo` the final shows `finalActions` called with the score, no "Continue to Next Week", the advance-week action is not called, and Sim to End (FAST SIM) is still on screen (unlike `spectator`); without `demo` nothing changes. Run it and see it fail
- [ ] T049 [P] [US2] Create `G/screens/demoScreen/components/demoInvite/demoInvite.test.tsx`: it shows the invite title and text and the score's context; "Criar conta para continuar" is a link whose `href` is `/play/signup?utm_source=demo`; "Jogar de novo" calls `window.location.assign('/demo')`. Run it and see it fail
- [ ] T050 [P] [US2] Extend `G/screens/demoScreen/demoScreen.test.tsx`: after the quarter ends the final shows the score and the invite, no "Continue to Next Week", and the advance-week action is never called. Run it and see it fail
- [ ] T051 [P] [US2] Create `G/server/actions/demo/demoGuidedGame.test.ts` (server project): after a whole demo quarter through the actions, an account created with `signUpForTest` has `readGuidedGame` `due`, and the `users` table is the same as before the demo. Run it; it pins behaviour the demo must not change, so its failure is shown by the mutation of `quickstart.md` section 2

### Implementation for User Story 2

- [ ] T052 [US2] Add `actions?: ReactNode` to `GameFinalModal` (renders it in place of the Continue button), `finalActions?` to `BroadcastOverlays`, and `demo?: { finalActions }` to `LiveGameBroadcastProps` in `G/components/liveGameUi/types.ts`, wired in `liveGameBroadcast.tsx` as `contracts/demoPage.md` says; T047 and T048 pass (depends on T047, T048)
- [ ] T053 [US2] Create `G/screens/demoScreen/components/demoInvite/demoInvite.tsx` and pass it as `finalActions` in `demoScreen.tsx` with the registry's game id; T049, T050 and T051 pass (depends on T042, T049, T050, T051, T052)
- [ ] T054 [US2] Run the story's suites (`yarn workspace @endzone/website run test game/components/liveGameUi game/screens/demoScreen game/server/actions/demo`) and revert-check US2 (`quickstart.md` section 2, "Invite and sign-up"); record in Evidence

**Checkpoint**: the demo ends with the invite; US1 still passes

---

## Phase 5: User Story 3 - A public page cannot run the cost up, and the owner can close it (Priority: P3)

**Goal**: a per-address limit on starts and snaps, a cap per demo, a bounded situation and the `demo`
flag with admin bypass, so the page can be public and closed fast.

**Independent Test**: the server test starts demos from one address until the limit and checks the
next is refused with the Portuguese message and runs no snap; another checks the snap cap and the
budget; a page test checks the flag off answers not-found to a visitor and shows the demo to an
admin.

### Tests for User Story 3 (write first, see them fail)

- [ ] T055 [P] [US3] Create `G/server/demo/demoLimits.test.ts` (fake timers): 10 starts pass and the 11th is refused; another address is not affected; an hour on the count resets; `takeSnaps` charges and `snapsLeft` reaches 0; expired entries are dropped when a start comes in; in development the numbers are ten times larger. Run it and see it fail
- [ ] T056 [P] [US3] Create `G/server/actions/demo/demoActionsLimits.test.ts` (server project, `next/headers` mocked to a settable address): the 11th `startDemo` from one address answers `not_allowed` with `DEMO_TOO_MANY`, and `DemoGameFacade`'s methods are never called for it (spied); a snap whose situation has `playCount` 120 or whose `snap` is 120 answers `not_allowed` with `DEMO_CAP` and runs nothing; an address whose snap budget is used answers `DEMO_TOO_MANY_SNAPS` before any engine runs; `demoFinish` stops at the cap and at the quarter's end and charges the plays it played; with the flag closed all four answer `game_closed` and run nothing, and an admin session passes while it is closed; two addresses do not share a budget. Run it and see it fail
- [ ] T057 [P] [US3] Extend `W/app/demo/page.test.tsx`: flag closed and a visitor: `notFound()`; closed and a signed-in non-admin: `notFound()`; closed and an admin: the demo screen renders; open: it renders and reads no session. Run it and see the closed cases fail
- [ ] T058 [P] [US3] Extend `W/admin/server/actions/setFeatureFlag.test.ts` (switching `demo` forgets the demo answer and leaves `game` as it is), create `W/admin/lib/flagLabels.test.ts` (`demo` has the Portuguese title, description and `confirmOff` of `contracts/copy.md`; an unknown key shows its key) and extend `W/admin/server/data/listFeatureFlags.test.ts` (the migrated `demo` row is listed, off). Run them and see them fail
- [ ] T059 [P] [US3] Extend `W/proxy.test.ts`: no entry of `config.matcher` starts with `/demo`, so the page is outside the `game` flag. Run it (it passes today; its mutation is in `quickstart.md` section 2)
- [ ] T060 [P] [US3] Extend `G/screens/demoScreen/demoScreen.test.tsx`: a snap refused with `not_allowed` and a message pauses the game with the live game's banner showing the message and "Try again", and the game makes no play up; a refusal on Sim to End shows the same; after the cap the next retry is refused again. Run it and see it fail

### Implementation for User Story 3

- [ ] T061 [US3] Create `G/server/demo/demoLimits.ts` (R6: `takeStart`, `takeSnaps`, `snapsLeft`, `DEMO_STARTS_PER_ADDRESS` 10, `DEMO_SNAPS_PER_ADDRESS` set from T018's measured p99 by the rule of R19, the development factor); T055 passes (depends on T018, T055)
- [ ] T062 [US3] Wire the limits, the cap and the messages into `startDemo.ts`, `demoKickoff.ts`, `demoSnap.ts` and `demoFinish.ts` (`demoClientAddress`, `takeStart`, `snapsLeft`, `takeSnaps`, the `playCount` and `snap` checks, `demoFinish` passing `maxPlays` as the smaller of `DEMO_MAX_SNAPS` minus the situation's `playCount` and the address's snaps left); T056 and T060 pass (depends on T038, T056, T060, T061)
- [ ] T063 [US3] Gate `W/app/demo/page.tsx` with `demoGate()` (`notFound()` when closed); T057 passes (depends on T043, T057)
- [ ] T064 [US3] Make `W/admin/server/actions/setFeatureFlag.ts` call `forgetDemoAvailability()` beside `forgetGameAvailability()` and add the `demo` entry to `W/admin/lib/flagLabels.ts` with the text of `contracts/copy.md`; T058 passes (depends on T022, T058)
- [ ] T065 [US3] Run the story's suites (`yarn workspace @endzone/website run test game/server/demo game/server/actions/demo app/demo proxy.test.ts admin lib/demoAvailability.test.ts game/screens/demoScreen`) and revert-check US3 (`quickstart.md` section 2, "Limits and the flag"); record in Evidence

**Checkpoint**: the page is gated, limited and closable; US1 and US2 still pass

---

## Phase 6: User Story 4 - The owner sees how the demo converts (Priority: P3)

**Goal**: the three events are sent with their properties, the live screen's own events stay silent
in the demo, and the funnel and the trend are on the retention funnel dashboard.

**Independent Test**: browser tests with a mocked `posthog-js` check the exact events and properties
of stories 1 and 2 and the silence of the live screen's; the catalog and chart tests pass with the
three events charted.

### Tests for User Story 4 (write first, see them fail)

- [ ] T066 [P] [US4] Create `W/lib/analytics/demoMode.test.ts` and extend `W/lib/analytics/trackEvent.test.ts` (mocked `posthog-js`, loaded): in demo mode `live_paused`, `live_speed_changed`, `live_play_replayed`, `live_coach_decides_toggled`, `fourth_down_decision`, `feature_used` and `session_ended` are not captured while `$pageview` and the three `demo_*` events are; after the function `enterDemoMode` returned is called every event is captured again; outside demo mode every event is captured as today. Run them and see them fail
- [ ] T067 [P] [US4] Create `G/lib/demoGame/demoEvents.test.ts`: the three sends carry exactly the properties of `contracts/events.md` and go through `trackEvent`, `demo_signup_clicked` with `sendInstantly`. Run it and see it fail
- [ ] T068 [P] [US4] Extend `G/hooks/useDemoStart/useDemoStart.test.ts` (`demo_started` once on an ok answer, also under `StrictMode`, none on a refused start), `G/screens/demoScreen/components/demoInvite/demoInvite.test.tsx` (`demo_finished` once with the two scores and `how` `played`, `simulated` after `markDemoSimulated`, not sent again on a re-render; `demo_signup_clicked` on the sign-up link and not on "Jogar de novo") and `G/screens/demoScreen/demoScreen.test.tsx` with the real `trackEvent` over a mocked `posthog-js`: pausing, changing the speed, answering a 4th down and replaying send nothing, and a whole demo captures `demo_started` and `demo_finished` and none of the live screen's events. Run them and see them fail
- [ ] T069 [P] [US4] Extend `W/lib/analytics/dashboards/retentionFunnelDashboard.test.ts`: the funnel `demo_to_account` has the five steps (the `$pageview` step with `$pathname` `/demo`), 7 days, the `$session_entry_utm_source` breakdown; the trend `demo_how_it_ends` is `demo_finished` by `how`. Run it and see it fail

### Implementation for User Story 4

- [ ] T070 [US4] Create `W/lib/analytics/demoMode.ts` and call `isSilencedByDemo` in `W/lib/analytics/trackEvent.ts`; add the three events to `BrowserEventProperties` in `eventProperties.ts` and to `EVENT_CATALOG` in `eventCatalog.ts` (texts of `contracts/events.md`); create `G/lib/demoGame/demoEvents.ts`; call them from `useDemoStart`, `DemoInvite` and, for demo mode, `DemoScreen`; add the two charts to `retentionFunnelDashboard.ts`; T066 to T069 pass and `catalogCoverage.test.ts`, `noRawCapture.test.ts` and `existingDashboards.test.ts` stay green with no snapshot change (depends on T053, T066, T067, T068, T069)
- [ ] T071 [US4] Run the story's suites (`yarn workspace @endzone/website run test lib/analytics game/lib/demoGame game/hooks/useDemoStart game/screens/demoScreen`) and revert-check US4 (`quickstart.md` section 2, "Events and charts"); record in Evidence

**Checkpoint**: the owner reads the demo funnel; the live game's charts are unchanged

---

## Phase 7: Polish and cross-cutting checks

- [ ] T072 Owner-side, before T073: draw the four artboards of the spec's Design source ("Demo · partida ao vivo", "Demo · fim do quarto e convite", "Demo · celular, tema claro", "Demo · limite atingido") on the "Redzone Boss Admin" canvas when it is reachable; note the artboards' names in Evidence. If the canvas is still unreachable, T073 runs against the live screen and the gap is reported, not hidden
- [ ] T073 Run `quickstart.md` section 3 in the Orca browser: the `demo` and `game` flags on locally, `localhost:3000/demo` served from this worktree (find it with `lsof -iTCP -sTCP:LISTEN` and `lsof -a -p <pid> -d cwd`; stop and tell the owner if it serves another folder), at 1440 and at 360 and 390 px, light and dark, with screenshots next to the artboards; check SC-004 (no sideways scroll, the 4th-down choices and the invite fully on screen) and SC-005 (a quarter takes about 5 minutes at the default speed); list every difference from the boards as intentional (citing `contracts/copy.md` or the spec) or a gap in `plan.md`'s "Prototype deviations" table, and fix the gaps before handing over
- [ ] T074 Revert check, consolidated: every row of `quickstart.md` section 2 has its failing line recorded in Evidence; after the batch run `ps -axo pid,ppid,etime,command | grep "node (vitest"` and kill any vitest whose PPID is 1 that the batch left behind
- [ ] T075 Check the style limits with `wc -l` on every new or changed file (components 200, hooks 100, services 150, utils 100, types 150, tests 300; the recorded exceptions in `plan.md`'s Complexity Tracking grew by no more than stated), that no new comment narrates a change or cites an issue, FR or task, and that every hunk maps to a task (the facade's diff is the five `protected` words and the four reads of the rule, nothing else)
- [ ] T076 [P] Update `CLAUDE.md`: `yarn db:demo-match` in the command list, and in the admin and flags text one line on the `demo` flag (off by default, independent of `game`, switched in `/admin/flags`, read by `lib/demoAvailability.ts`)
- [ ] T077 Full suites and gates: `yarn workspace @endzone/league run test`, `yarn workspace @endzone/website run test`, `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/database run test`, `yarn workspace @endzone/shared run test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`, `yarn workspace @endzone/tools run db:check-migrations`
- [ ] T078 Measurement (constitution VI): confirm the three events are sent only from `G/lib/demoGame/demoEvents.ts` through `trackEvent` (`noRawCapture.test.ts` green), the catalog and the two charts match `contracts/events.md`, and that the pull request notes `/sync-dashboards` for `/finish-issue RED-143`, that the owner switches `demo` on only with `game` on, that shared links end in `?utm_source=itch|hn|ph`, and the spec's `Home highlight` proposal; title the pull request `RED-143: Partida demo jogável sem cadastro (1 quarto contra a IA)` with `.github/PULL_REQUEST_TEMPLATE.md`; run `yarn build:website` and the two greps of `quickstart.md` section 1 (the engine must not be in the browser chunks), and after the push run `yarn ci:local`
- [ ] T079 Run `quickstart.md` start to end once more on the final code and record the result in Evidence

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup; blocks every story. Inside it: the rule (T003, T004), the
  teams (T005 to T010; T008 needs T004), the engine step (T011 to T018; T016 needs T004, T008, T012,
  T014), the flag and wrapper (T019 to T026; independent of the engine step).
- **US1 (Phase 3)**: after Foundational. The tests T027 to T036 are independent of one another;
  T033 (the double) is read by T035. Implementation order: T037, T038, T039, T040, T041, T042, T043.
- **US2 (Phase 4)**: after US1's T042 (the screen exists). T047 to T051 are independent.
- **US3 (Phase 5)**: after US1's T038 and T043; needs T018 (the measured numbers) for T061.
- **US4 (Phase 6)**: after US2's T053 (the invite) and US1's T042.
- **Polish (Phase 7)**: after every story. T072 (owner) precedes T073.

### User story dependencies

- **US1** has no dependency on another story.
- **US2** builds on US1's screen but is tested on its own double.
- **US3** gates and limits US1's actions and page; its tests fail on the code US1 leaves open.
- **US4** adds events to US1's and US2's components.

### Parallel opportunities

- T003, T005, T007, T009, T011, T013, T019, T021, T023, T025 (different files, tests only).
- Within a story every `[P]` test task; then the implementation tasks in the order above.
- Stories US2, US3 and US4 can run in parallel after US1's checkpoint (they touch different files,
  apart from `demoScreen.test.tsx` and `useDemoStart.test.ts`, which the stories extend in turn).

---

## Implementation Strategy

### MVP first (User Story 1)

1. Setup, then Foundational (the engine step must pass T015 and T017 before anything else).
2. US1: the real server plays a whole quarter with no row written; the mocked screen test plays it
   through the live game.
3. Stop and validate US1 (T045, T046).

### Incremental delivery

1. US2 adds the invite; US3 closes the cost and the flag; US4 measures. The page is public only
   after US3, so the flag stays off until US1 to US4 are merged.
2. Polish: the artboards (owner), the browser check, the revert check, the gates.

### Notes

- Task count: Setup 2, Foundational 24, US1 20, US2 8, US3 11, US4 6, Polish 8.
- The owner's task is T072; everything else runs unattended.

---

## Evidence (filled in while implementing)

**Baseline (T001)**: not run yet.

**Measured quarter (T018)**: not run yet.

| Statistic                                                                     | Snaps |
| ----------------------------------------------------------------------------- | ----- |
| minimum                                                                       |       |
| median                                                                        |       |
| 99th percentile                                                               |       |
| maximum                                                                       |       |
| `DEMO_QUARTER_SNAPS_P99` / `DEMO_MAX_SNAPS` / `DEMO_SNAPS_PER_ADDRESS` set to |       |

**Revert check (T046, T054, T065, T071, T074)**: each behaviour was broken in the source, its tests
run and seen failing, then restored and seen passing. The failing line of each:

| Story | Behaviour removed | Test file(s) | Failing line |
| ----- | ----------------- | ------------ | ------------ |
| US1   |                   |              |              |
| US2   |                   |              |              |
| US3   |                   |              |              |
| US4   |                   |              |              |

**Browser check (T073)**: not run yet.

| Viewport and theme | Screenshot | Differences from the artboards (intentional, gap) |
| ------------------ | ---------- | ------------------------------------------------- |
| 1440, dark         |            |                                                   |
| 1440, light        |            |                                                   |
| 390, light         |            |                                                   |
| 360, dark          |            |                                                   |

**Gates (T077)**: not run yet.
