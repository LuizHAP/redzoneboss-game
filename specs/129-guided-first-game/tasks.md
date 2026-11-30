---
description: 'Task list for RED-129: retention, guided first game on the first visit'
---

# Tasks: Retention: Guided First Game on the First Visit

**Input**: Design documents from `specs/129-guided-first-game/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II, FR-024). Each story's tests are written first and seen failing
before its code. The revert check in `quickstart.md` section 2 proves each one fails with the
behaviour removed.

**Organization**: grouped by user story, in the spec's priority order, then the removal of the old
tutorial (FR-016 to FR-018) and the polish. Paths are from the repository root; `W/` stands for
`packages/website/`, `G/` for `packages/website/game/`. Website tests run with
`yarn workspace @endzone/website run test <path>`, tools tests with
`yarn workspace @endzone/tools run test <path>`. Browser tests mock `@/lib/analytics/trackEvent`.
Live game tests mock the game's server actions as the engine tests do:
`vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'))`,
the same for `playSnap`, answered by `snapCheckingServer()`. Server tests run on PGlite with
`signInForTest`. Add no comment that narrates a task or cites an FR or task ID; a comment is only for
a non-obvious why. Never start the site's dev server. Do not touch the engine package,
`executePlayAsync.ts`, `PauseModal`, `quickStartGuide.tsx`, `chartQueries.ts`, `chartFilters.ts`,
`existingDashboards.test.ts` or its snapshot, `getWatchGamePage.ts` (beyond its type), `user_settings`
or `G/server/testing/twoPlayersForTest.ts`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves; Setup, Foundational, Removal and Polish tasks carry
  none

## Phase 1: Setup

**Purpose**: a working worktree and a known baseline before any code changes

- [x] T001 In `.worktrees/red-129`, run `yarn install` and copy `.env` and `.env.development.local` from the main checkout; run the baseline `yarn workspace @endzone/website run test game/lib/gamePlay game/hooks/useCoinTossCeremony game/hooks/useGameKeyboardShortcuts game/hooks/useLiveGameBroadcast game/screens/liveGameScreen game/components/liveGameUi game/components/gameShell game/screens/profileScreen game/server/data/games game/server/actions/me lib/analytics` and `yarn workspace @endzone/tools run test src/db`; record any failure that already exists before going on
- [x] T002 Check that the branch sits on the newest `origin/main` and that the newest file in `supabase/migrations/` is `20261128135413_account_signup_origin.sql`; if `main` moved, update the branch first so the new migration's timestamp is the newest (`docs/DATABASE_MIGRATIONS.md`)

**Checkpoint**: baseline known

---

## Phase 2: Foundational

**Purpose**: the account's state in the database, the steps, and the state reaching the live game
screen. Every story needs them.

**CRITICAL**: no story starts before this phase is done.

- [x] T003 [P] Write `packages/tools/src/db/guidedGameMigration.test.ts` following `remoteSchemaMigration.test.ts`: a `PGlite` with `SUPABASE_PLATFORM_STUBS`, every migration before the file ending in `_guided_first_game.sql`, then `insert into auth.users` an account (the trigger makes its `users` row), then the new file; expect that account's `guided_game` to be `'done'`; insert a second account after it and expect `'due'`; expect `update users set guided_game = 'other'` to be refused by `users_guided_game_check`. Run it and see it fail (no such file)
- [x] T004 Add `GUIDED_GAME_STATES`, `GuidedGameState` and the `guidedGame` column with its `enumCheck` table callback to `packages/database/src/schema/users.ts`, exactly as `data-model.md` section 1
- [x] T005 Run `yarn workspace @endzone/tools run db:generate --name guided_first_game`; check that `supabase/migrations/<timestamp>_guided_first_game.sql` holds the `ADD COLUMN` and the check of `data-model.md`; append `--> statement-breakpoint`, the one comment line and `UPDATE "users" SET "guided_game" = 'done';`; keep the updated `supabase/migrations/meta/_journal.json` and the new `meta/<timestamp>_snapshot.json`; run `yarn workspace @endzone/tools run db:check-migrations`, `yarn db:reset`, and T003's test, which now passes (depends on T003, T004)
- [x] T006 [P] Create `G/lib/guidedGame/types.ts` (`GuidedGameStepId`, `GuidedGameStep`) and `G/lib/guidedGame/guidedGameSteps.ts` (`GUIDED_GAME_ID = 'first_game'`, `GUIDED_GAME_TARGET = 'data-guided-game-target'`, `GUIDED_GAME_STEPS` with the four ids, titles and texts of `contracts/copy.md`, in FR-005's order)
- [x] T007 [P] Add to `G/server/data/games/getGamePage.test.ts`: a new account's page has `guidedGame: 'due'`; after `db.update(users).set({ guidedGame: 'done' })` for that account it has `'done'`; with `'replay'` it has `'replay'`. Run and see it fail
- [x] T008 Create `G/server/data/guidedGame/readGuidedGame.ts` (`contracts/guidedGameState.md`); add `guidedGame: GuidedGameState` to `GamePage` and `'guidedGame'` to `WatchGamePage`'s `Omit` in `G/server/data/games/types.ts`; read it in `getGamePage.ts`'s `Promise.all` and return it; T007 passes (depends on T004, T007)
- [x] T009 [P] In `G/screens/liveGameScreen/liveGameScreen.test.tsx`, add `guidedGame: 'due'` to the page and expect it among the props `LiveGameBroadcast` receives, and kept when a re-render hands `guidedGame: 'done'` (the screen keeps its first props). Run and see it fail
- [x] T010 Add `guidedGame?: GuidedGameState` to `LiveGameBroadcastProps` in `G/components/liveGameUi/types.ts` and pass `guidedGame={page.guidedGame}` in `G/screens/liveGameScreen/liveGameScreen.tsx`; T009 passes (depends on T008, T009)

**Checkpoint**: the account's state exists, starts right for old and new accounts, and reaches the
live game screen

---

## Phase 3: User Story 1 - A new player learns the live game in four steps (Priority: P1) MVP

**Goal**: on a due account's live game, the game holds after the kickoff and the four steps light
PLAY/PAUSE, the caption, the down and distance and the speed; Jogar closes it, stores done and
the game runs.

**Independent Test**: the screen test renders the live game for a due account, lets the kickoff
end, and checks step 1 over PLAY/PAUSE with no snap requested, Próximo through the four steps, and
Jogar closing it, storing done and requesting snap 1.

### Tests for User Story 1 (write first, see them fail)

- [x] T011 [P] [US1] Create `G/lib/gamePlay/useGameEngineHeldStart.test.ts` on `liveGameHarness` (plain and StrictMode, like `useGameEngineCeremonySpeed.test.ts`): after `initialize`, `tossCoin`, `kickOff`, `run((actions) => actions.proceedToGamePlay({ held: true }))` and 10 s of fake time, `server.requests` holds only the kickoff, and `state()` has `ceremonyPhase: 'none'`, `isPlaying: true`, `isPaused: true`, phase `normal_play`; the mocked `trackEvent` got no `live_paused`; after `run((actions) => actions.resumeGame())`, snap 1 is requested once and plays show
- [x] T012 [P] [US1] In `G/hooks/useCoinTossCeremony/useCoinTossCeremony.test.ts`: on `kickoff_result` with `holdFirstSnap: true`, `proceedToGamePlay` is called once with `{ held: true }`; with `holdFirstSnap: false`, once with no argument (today's behaviour)
- [x] T013 [P] [US1] In `G/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts.test.ts`: with `guideOpen: true`, Space, F, `1` (with a 4th-down prompt) and Escape call none of `startGame`, `pauseGame`, `resumeGame`, `toggleFullscreen`, `submitDecision`, `setPendingPauseModal`, `setShowPauseModal`, and Space's event is not `defaultPrevented`; with `guideOpen: false` the existing cases still pass
- [x] T014 [P] [US1] Create `G/components/guidedGame/guidedGameOverlay/cardPlacement.test.ts`: a target near the top places the card below with the arrow at the target's centre; a target near the bottom places it above; at 360 × 640, 390 × 844 and 430 × 932 every placement keeps the card's four sides inside the viewport with a 12 px margin and a width of `viewport - 24`; at 1280 × 800 the width is 360; `target: null` centres the card with `arrowLeft: null` and `side: 'centre'`
- [x] T015 [P] [US1] Create `G/hooks/useGuidedTarget/useGuidedTarget.test.ts`: with two elements carrying `data-guided-game-target="play_call"` (stubbed `getBoundingClientRect`), the hook returns their union; with none, `null`; it calls `scrollIntoView` on the first match with `{ block: 'center', behavior: 'smooth' }`, and `'auto'` when `matchMedia('(prefers-reduced-motion: reduce)')` matches; a `scroll` event re-measures (stub `Element.prototype.scrollIntoView`, absent in jsdom)
- [x] T016 [P] [US1] Create `G/components/guidedGame/guidedGameOverlay/guidedGameOverlay.test.tsx`: for each step, a `dialog` named by the step's title shows "`n` de 4" and the text of `contracts/copy.md`; step 1 has Pular and Próximo and no Voltar; steps 2 and 3 add Voltar; step 4 reads Jogar; the outline sits at the target's stubbed rectangle plus its padding; the target is scrolled into view on each step; Próximo, Voltar and Jogar call `onNext`, `onBack`, `onNext`; focus lands on the primary button and returns to the previously focused element on unmount; Tab from the last button wraps to the first
- [x] T017 [P] [US1] Create `G/server/actions/me/finishGuidedGame.test.ts` (server project, `teamPlayerForTest` or `twoPlayersForTest` and `signInForTest`): it answers `{ ok: true, data: null }` and sets the signed-in account's `guided_game` to `'done'` from `'due'` and from `'replay'`; the other account is untouched; without a session it answers `not_signed_in` and changes nothing
- [x] T018 [P] [US1] Create `G/hooks/useGuidedFirstGame/useGuidedFirstGame.test.ts` (mock `@game/server/actions/me/finishGuidedGame`): `guidedGame: 'due'` gives `holdFirstSnap: true` and `open: false` during the ceremony, `open: true` once `ceremonyPhase` is `'none'` with `isPlaying`; `'done'` or `undefined` gives both false; `isGameOver` or `openedFinished` keeps it closed; `next` and `back` move `stepNumber` within 1 to 4; `next` on step 4 closes it (`open: false`, `holdFirstSnap: false`), calls `resumeGame` once when `startsWithCeremony` is true and never when false, and calls `finishGuidedGame` once
- [x] T019 [US1] Create the helper `G/__tests__/mocks/guidedGameScreen/renderGuidedLiveGame.tsx` (renders `LiveGameScreen` for `HOME` and `AWAY` with a given `guidedGame` and `initialization`, fake timers, `snapCheckingServer()`, mocked `next/navigation`, `finishGuidedGame` and `trackEvent`, stubbed `scrollIntoView`; exposes `advance`, `server` and `finishGuidedGame`), then `G/screens/liveGameScreen/liveGameScreenGuidedGame.test.tsx`: with `'due'`, after the coin toss and kickoff, the dialog "1 de 4" appears, `server.requests` holds only the kickoff for 10 s, and the element with `data-guided-game-target="snap"` is the PLAY/PAUSE button reading PLAY; Space, F and `1` change nothing; Próximo three times names "A jogada", "O 4th down", "A velocidade"; Jogar removes the dialog, calls `finishGuidedGame` once and snap 1 is requested; a reopened game (`initialization.liveGame` from `freshGame` plus a saved game at snap 5) shows the dialog at once and, after Jogar, requests no snap and still reads PLAY

### Implementation for User Story 1

- [x] T020 [US1] Change `proceedToGamePlay` to `(options?: { held?: boolean }) => void` in `G/lib/gamePlay/types.ts` and, in `G/lib/gamePlay/useGameEngine.ts`, write `isPaused: options?.held === true` into the `stateRef` update and the `setState`, and skip `scheduleNextPlay()` when held; T011 passes
- [x] T021 [US1] Add `holdFirstSnap: boolean` to `G/hooks/useCoinTossCeremony/types.ts` and call `proceedToGamePlay(holdFirstSnap ? { held: true } : undefined)` in `useCoinTossCeremony.ts`; T012 passes (depends on T020)
- [x] T022 [US1] Add `guideOpen: boolean` to `UseGameKeyboardShortcutsParams` in `G/hooks/useGameKeyboardShortcuts/types.ts` and return first thing in `createGameKeyDownHandler` (`gameKeyDownHandler.ts`) when it is true; T013 passes
- [x] T023 [P] [US1] Add `data-guided-game-target` (through `GUIDED_GAME_TARGET`) to the PLAY/PAUSE and speed buttons in `G/components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.tsx`, to the chip `span`, the caption `p` and the empty placeholder `p` in `.../playCaption/playCaption.tsx`, and to `down-chip` in `G/components/liveGameUi/broadcastScoreboard/components/scoreboardClock/scoreboardClock.tsx`; nothing else in those files changes
- [x] T024 [P] [US1] Create `G/components/guidedGame/guidedGameOverlay/cardPlacement.ts` (pure, under 100 lines, `contracts/liveGameGuide.md`); T014 passes
- [x] T025 [P] [US1] Create `G/hooks/useGuidedTarget/useGuidedTarget.ts` (under 100 lines, `usePrefersReducedMotion`, passive scroll and resize listeners removed on change and unmount); T015 passes
- [x] T026 [P] [US1] Create `G/hooks/useGuidedGameKeys/useGuidedGameKeys.ts`: a `window` keydown listener while mounted, Tab and Shift+Tab wrap inside the card's buttons, Escape calls `onSkip` with `preventDefault`; it saves the focused element on mount and focuses it again on unmount
- [x] T027 [US1] Create `G/components/guidedGame/guidedGameOverlay/types.ts`, `components/guidedGameCard/guidedGameCard.tsx` and `guidedGameOverlay.tsx` (each under 200 lines) per `contracts/liveGameGuide.md` and the boards: pointer-catching layer, spread-shadow outline and dim (`rgba(0,0,0,0.55)` light, `0.68` dark), card with "`n` de 4", dots, title, text, Pular, Voltar, Próximo or Jogar, 44 px buttons, arrow, `motion-safe` transitions; T016 passes (depends on T024 to T026)
- [x] T028 [P] [US1] Create `G/server/actions/me/finishGuidedGame.ts` (`'use server'`, `playerAction(z.undefined(), …, { name: 'finishGuidedGame', refreshes: false })`, `contracts/guidedGameState.md`); T017 passes
- [x] T029 [US1] Create `G/hooks/useGuidedFirstGame/types.ts` and `useGuidedFirstGame.ts` (under 100 lines, `data-model.md` 4, `contracts/liveGameGuide.md`): close first, `resumeGame()` when `startsWithCeremony`, then `void finishGuidedGame()`; T018 passes (depends on T028)
- [x] T030 [US1] Wire it: in `G/hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts` call `useGuidedFirstGame` with the page's `guidedGame`, `startsWithCeremony: initialization.liveGame === null` and the game slices, pass `holdFirstSnap` to `useCoinTossCeremony` and `guideOpen: guide.open` to `useGameKeyboardShortcuts`, return `guide`; in `G/components/liveGameUi/liveGameBroadcast.tsx` render `GuidedGameOverlay` for `GUIDED_GAME_STEPS[guide.stepNumber - 1]` when `guide.open`; keep the added lines to the minimum (plan Complexity Tracking); T019 passes (depends on T020 to T029)
- [x] T031 [US1] Run the US1 tests and the existing `G/hooks/useLiveGameBroadcast`, `G/components/liveGameUi`, `G/lib/gamePlay` suites; all pass

**Checkpoint**: User Story 1 works on its own. Mid-build preview for the owner: screenshots of the
four steps at 1280 and 390 next to the boards, and the Decisions to confirm in plan.md

---

## Phase 4: User Story 2 - The player can skip at any moment, and the game never waits (Priority: P1)

**Goal**: Pular or ESC on any step closes the trail at once and the game runs; a failed save
changes nothing on screen; a missing element gives a centred card.

**Independent Test**: the screen test taps Pular on step 2 and sees the overlay gone, snap 1
requested and the save called; with a failing save the game still runs.

### Tests for User Story 2 (write first, see them fail)

- [x] T032 [P] [US2] In `G/screens/liveGameScreen/liveGameScreenGuidedGame.test.tsx`: Pular on step 2 removes the dialog, calls `finishGuidedGame` once and snap 1 is requested; Escape on step 3 does the same and the pause menu does not open; with `finishGuidedGame` resolving `{ ok: false, error: 'failed' }`, and in another case rejecting, Jogar still removes the dialog, snap 1 is requested and no error text appears
- [x] T033 [P] [US2] In `G/components/guidedGame/guidedGameOverlay/guidedGameOverlay.test.tsx`: with no element for the step, the card is centred in the viewport, no outline is drawn, and Próximo still calls `onNext`; Pular and Escape call `onSkip`
- [x] T034 [P] [US2] In `G/hooks/useGuidedFirstGame/useGuidedFirstGame.test.ts`: `skip` on each of the four steps closes the trail, resumes once (when `startsWithCeremony`) and saves once; a rejected `finishGuidedGame` leaves no unhandled rejection

### Implementation for User Story 2

- [x] T035 [US2] Make T032 to T034 pass in `G/hooks/useGuidedFirstGame/useGuidedFirstGame.ts` (`skip`, `.catch(() => undefined)`, ignore `ok: false`), `G/components/guidedGame/guidedGameOverlay/guidedGameOverlay.tsx` (centred fallback) and `G/hooks/useGuidedGameKeys/useGuidedGameKeys.ts` (Escape); pass `onSkip={guide.skip}` from `G/components/liveGameUi/liveGameBroadcast.tsx`
- [x] T036 [US2] Run the US1 and US2 tests; all pass

**Checkpoint**: User Stories 1 and 2 work; skipping never blocks the game

---

## Phase 5: User Story 3 - The trail shows once per account (Priority: P1)

**Goal**: a done account never sees the trail again on any device; leaving in the middle keeps it
due; watched, finished and Central-simulated games never show it.

**Independent Test**: the screen test renders the live game for a done account and sees no step
and snap 1 requested; the server test reads the state from the account.

### Tests for User Story 3 (write first, see them fail)

- [x] T037 [P] [US3] Create `G/screens/liveGameScreen/liveGameScreenGuidedGameRepeat.test.tsx` on `renderGuidedLiveGame`: `guidedGame: 'done'` shows no dialog, requests snap 1 after the kickoff as today, and Space pauses the game; a finished game (`initialization.finishedGame` set) with `'due'` shows no dialog; `LiveGameBroadcast` rendered with `spectator` and no `guidedGame` (the watched game) shows no dialog; `finishGuidedGame` is never called in these cases
- [x] T038 [P] [US3] In `G/hooks/useGuidedFirstGame/useGuidedFirstGame.test.ts`: unmounting while open calls no `finishGuidedGame` and no `resumeGame` (leaving keeps the account due); a new mount with `'due'` starts at step 1
- [x] T039 [P] [US3] In `G/server/data/games/getGamePage.test.ts`: with the account signed in (`signInForTest`), `finishGuidedGame()` then a fresh `getGamePage` answers `guidedGame: 'done'` (the state is the account's, read on each page load)

### Implementation for User Story 3

- [x] T040 [US3] Make T037 to T039 pass with no new behaviour beyond `useGuidedFirstGame`'s open condition; confirm `G/screens/watchScreen/` passes no `guidedGame` and `getWatchGamePage.ts` is unchanged; run the US1 to US3 tests

**Checkpoint**: the trail shows once per account

---

## Phase 6: User Story 4 - The player can see the trail again from Help (Priority: P2)

**Goal**: the account menu has "Help"; the Help screen's card "Primeira partida guiada" with Rever
sets the trail due again as a replay, with a confirmation or a failure line.

**Independent Test**: the menu test follows Help to `/play/help`; the card test taps Rever and sees
the confirmation and the action called; the server test sees `done` become `replay`.

### Tests for User Story 4 (write first, see them fail)

- [x] T041 [P] [US4] In `G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.test.tsx`: the open menu lists Profile, Help, What's new, Sign Out in that order; Help is a link to `/play/help`; clicking it sends `feature_used` with `header.help_link`
- [x] T042 [P] [US4] Create `G/server/actions/me/replayGuidedGame.test.ts`: a `done` account becomes `replay`; a `due` account stays `due` and a `replay` account stays `replay`, both answering `{ ok: true, data: null }`; the other account is untouched; without a session it answers `not_signed_in` and changes nothing
- [x] T043 [P] [US4] Create `G/components/help/guidedGameReplayCard/guidedGameReplayCard.test.tsx` (mock `@game/server/actions/me/replayGuidedGame`): the card shows its title, description and Rever; Rever sends `feature_used` with `help.guided_game_replay`, calls the action once, then shows "Pronto. As dicas aparecem no seu próximo jogo ao vivo." in a `status` and disables Rever; with `{ ok: false }`, and with a rejection, it shows "Não deu certo. Tente de novo." and Rever stays enabled and calls the action again
- [x] T044 [P] [US4] Create `G/screens/helpScreen/helpScreen.test.tsx`: the title "Help & Quick Start Guide" and the back link are unchanged, the card "Primeira partida guiada" comes before the Quick Start Guide's content
- [x] T045 [P] [US4] In `G/screens/liveGameScreen/liveGameScreenGuidedGameRepeat.test.tsx`: `guidedGame: 'replay'` shows the trail after the kickoff as for `'due'`

### Implementation for User Story 4

- [x] T046 [US4] Add `'header.help_link': "The account menu's link to Help"` and `'help.guided_game_replay': "The Help screen's Rever of the guided first game"` to `W/lib/analytics/featureCatalog.ts`
- [x] T047 [P] [US4] Create `G/server/actions/me/replayGuidedGame.ts` (`'use server'`, `playerAction(z.undefined(), …, { name: 'replayGuidedGame', refreshes: false })`, update only where `guided_game = 'done'`); T042 passes
- [x] T048 [P] [US4] Add the Help item with `CircleHelp` between Profile and What's new in `G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx` (`contracts/helpReplay.md`); T041 passes (depends on T046)
- [x] T049 [US4] Create `G/components/help/guidedGameReplayCard/guidedGameReplayCard.tsx` (under 200 lines, states of `contracts/helpReplay.md`, layout of the board "Ajuda · Rever") and render it above `QuickStartGuide` in `G/screens/helpScreen/helpScreen.tsx`; T043 to T045 pass (depends on T046, T047)
- [x] T050 [US4] Run the US4 tests and `G/components/gameShell`; all pass

**Checkpoint**: Help is reachable and Rever brings the trail back

---

## Phase 7: User Story 5 - The owner sees whether the trail is seen, finished or skipped (Priority: P2)

**Goal**: the three events are sent with `replay`, catalogued without `offDashboard`, and charted on
"Redzone · Funil de retenção".

**Independent Test**: the catalog, events and dashboard tests pass; the hook test checks the exact
events and properties of a finished, a skipped and a replayed showing.

### Tests for User Story 5 (write first, see them fail)

- [x] T051 [P] [US5] Rewrite `W/lib/analytics/tutorialEvents.test.ts`: each of the three events is a browser event with a description and no `offDashboard`; each is on a chart of `RETENTION_FUNNEL_DASHBOARD`; the only non-test source file that names them, outside the catalog files, is `game/lib/guidedGame/guidedGameEvents.ts`
- [x] T052 [P] [US5] In `W/lib/analytics/dashboards/retentionFunnelDashboard.test.ts`: the three charts of `contracts/events.md` with their keys, names, series, filters (`tutorial: 'first_game'`, `replay: false`, each step's id), `step` breakdown and one-day windows; `filterTestAccounts` is `true` on all eight charts
- [x] T053 [P] [US5] In `G/hooks/useGuidedFirstGame/useGuidedFirstGame.test.ts` (mocked `trackEvent`): a finished showing sends exactly one `tutorial_shown` `{ tutorial: 'first_game', replay: false }` and four `tutorial_step_completed` with `step` and `step_number` 1 to 4, `steps_total: 4`, `replay: false`; a showing skipped on step 3 sends one shown, two completed and one `tutorial_skipped` `{ tutorial: 'first_game', step: 'fourth_down', step_number: 3, replay: false }`; Voltar sends nothing and Próximo again on a step already completed sends nothing; `'replay'` sends `replay: true` on every event; under StrictMode `tutorial_shown` is sent once
- [x] T054 [P] [US5] In `G/screens/liveGameScreen/liveGameScreenGuidedGame.test.tsx`: after Jogar, the `tutorial_*` calls of the mocked `trackEvent` are the five of a finished showing, in order

### Implementation for User Story 5

- [x] T055 [US5] Add `replay: boolean` to the three events in `W/lib/analytics/tutorialEventProperties.ts` (`contracts/events.md`)
- [x] T056 [US5] Remove `offDashboard` from the three entries and the `TUTORIAL_OFF_DASHBOARD` constant in `W/lib/analytics/eventCatalog.ts`
- [x] T057 [US5] Create `G/lib/guidedGame/guidedGameEvents.ts` (three senders through `trackEvent`) and call them from `G/hooks/useGuidedFirstGame/useGuidedFirstGame.ts` with `shownRef` and `completedRef`; T053 and T054 pass (depends on T055)
- [x] T058 [US5] Add the three charts to `W/lib/analytics/dashboards/retentionFunnelDashboard.ts` exactly as `contracts/events.md`; T051 and T052 pass (depends on T056, T057)
- [x] T059 [US5] Run `yarn workspace @endzone/website run test lib/analytics`: `catalogCoverage.test.ts` and `existingDashboards.test.ts` pass and `git diff --stat W/lib/analytics/dashboards/__snapshots__/` shows nothing

**Checkpoint**: every story works and is measured

---

## Phase 8: Removal of the old tutorial (FR-016 to FR-018)

**Purpose**: one tutorial overlay remains; the unmounted tutorial code goes.

- [x] T060 Delete `G/components/onboarding/tutorialOverlay.tsx`, `tutorialTooltip.tsx`, `welcomeModal.tsx`, `helpMenu.tsx`, `helpMenu.test.tsx` and `G/components/onboarding/__tests__/` (`tutorialOverlay.test.tsx`, `tutorialTooltip.test.tsx`, `welcomeModal.test.tsx`); `quickStartGuide.tsx` stays
- [x] T061 Delete `G/lib/tutorial/tutorialContent.ts` and remove every `data-tutorial-target` attribute from `G/screens/rosterScreen/rosterScreen.tsx`, `G/screens/franchiseScreen/franchiseScreen.tsx`, `G/components/roster/rosterSummary/rosterSummary.tsx`, `G/components/roster/playerTable/playerTable.tsx`, `G/components/roster/playerGrid/playerGrid.tsx` and `G/components/roster/rosterFilters/rosterFilters.tsx`, changing nothing else on those lines (a wrapper `div` that existed only for the attribute stays, so the layout does not move)
- [x] T062 Delete `G/lib/onboarding.tsx` and `G/lib/__tests__/onboarding.test.tsx`, and remove `OnboardingProvider` and its import from `G/components/gameShell/gameShell.tsx`
- [x] T063 Remove the "Tutorial" section, `handleReplayTutorial`, `useOnboarding` and any import left unused by them from `G/screens/profileScreen/profileScreen.tsx`; in `profileScreen.test.tsx`, remove the `@game/lib/onboarding` mock and the "replay tutorial" block, and assert that no "Replay Tutorial" button renders
- [x] T064 Delete `G/server/actions/me/resetTutorial.ts` and `resetTutorial.test.ts`
- [x] T065 Remove the `tutorial-*` keyframes and classes (the block from `@keyframes tutorial-overlay-fade-in` to `.tutorial-spotlight-move`) from `W/app/globals.css`
- [x] T066 Remove the `OnboardingContext` line from `CLAUDE.md`'s "Game State Management" list, since the provider is gone
- [x] T067 `grep -rnE "TutorialOverlay|TutorialTooltip|WelcomeModal|HelpMenu|tutorialContent|useOnboarding|OnboardingProvider|resetTutorial|data-tutorial-target|tutorial-(overlay|spotlight|tooltip|contextual|transition)" packages/website` finds nothing; run `yarn workspace @endzone/website run test game/screens/profileScreen game/components/gameShell game/screens/rosterScreen game/screens/franchiseScreen game/components/roster game/screens/helpScreen`; all pass

**Checkpoint**: only the guided game's overlay remains

---

## Phase 9: Polish and cross-cutting checks

- [x] T068 Check the style limits with `wc -l` on every new or changed file (components 200, hooks 100, utils 100, types 150, tests 300; the recorded exceptions in plan.md's Complexity Tracking grew by no more than stated), that no new comment narrates a change or cites an issue, FR or task, and that every hunk maps to a task
- [x] T069 Revert check: for every row of `quickstart.md` section 2, break the behaviour, run its command, see the named test fail with the symptom, restore it and see it pass; record the failing test names for the pull request's "How it was tested"
- [x] T070 Full suites and gates: `yarn workspace @endzone/website run test`, `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/database run test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn workspace @endzone/tools run db:check-migrations`
- [ ] T071 Run `quickstart.md` section 3 in the Orca browser, desktop 1280 and phone 390 and 360, with screenshots next to each board; list every deviation from the boards as intentional (citing plan.md's table or `contracts/copy.md`) or as a gap, and fix the gaps before handing over
- [x] T072 Measurement (constitution VI): confirm the three events are sent only from `guidedGameEvents.ts`, the two features from their components, and that the pull request notes `/sync-dashboards` for `/finish-issue RED-129` (`quickstart.md` section 4)

---

## Implementation evidence (2026-11-28)

**Revert check (T069)**: each behaviour was broken in the source, its tests run and seen failing,
then restored and seen passing. The failing line of each:

| Behaviour removed                                                 | Test file(s)                                                                   | Failing line                                                                                                                                      |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| migration UPDATE removed                                          | guidedGameMigration.test.ts                                                    | AssertionError: expected 'due' to be 'done'                                                                                                       |
| column default 'done'                                             | guidedGameMigration.test.ts                                                    | AssertionError: expected 'done' to be 'due'                                                                                                       |
| getGamePage returns constant 'due'                                | getGamePage.test.ts                                                            | AssertionError: expected 'due' to be 'done'                                                                                                       |
| LiveGameScreen does not pass guidedGame                           | liveGameScreen.test.tsx                                                        | AssertionError: expected undefined to be 'due'                                                                                                    |
| card not clamped to the viewport                                  | cardPlacement.test.ts                                                          | AssertionError: expected 804 to be less than or equal to 628                                                                                      |
| scrollIntoView not called                                         | useGuidedTarget.test.ts                                                        | AssertionError: expected "spy" to be called once, but got 0 times                                                                                 |
| focus not returned on close                                       | guidedGameOverlay.test.tsx                                                     | Error: expect(element).toHaveFocus()                                                                                                              |
| Tab not trapped                                                   | guidedGameOverlay.test.tsx                                                     | Error: expect(element).toHaveFocus()                                                                                                              |
| outline without padding                                           | guidedGameOverlay.test.tsx                                                     | AssertionError: expected { top: '600px', left: '900px', …(2) } to deeply equal { top: '594px', left: '894px', …(2) }                              |
| finishGuidedGame writes every account                             | finishGuidedGame.test.ts                                                       | AssertionError: expected 'done' to be 'due' // Object.is equality                                                                                 |
| resumeGame called for a reopened game (hook)                      | useGuidedFirstGame.test.ts                                                     | AssertionError: expected "spy" to be called +0 times, but got 1 times                                                                             |
| { held: true } ignored by the engine                              | useGameEngineHeldStart.test.ts                                                 | AssertionError: expected [ 'kickoff', 'playSnap', …(5) ] to deeply equal [ 'kickoff' ]                                                            |
| ceremony does not pass holdFirstSnap                              | useCoinTossCeremony.test.ts                                                    | AssertionError: expected "spy" to be called with arguments: [ { held: true } ]                                                                    |
| guideOpen early return dropped                                    | useGameKeyboardShortcuts.test.ts                                               | AssertionError: expected true to be false // Object.is equality                                                                                   |
| { held: true } ignored (screen)                                   | liveGameScreenGuidedGame.test.tsx                                              | Error: expect(element).toHaveTextContent()                                                                                                        |
| ceremony does not pass holdFirstSnap (screen)                     | liveGameScreenGuidedGame.test.tsx                                              | Error: expect(element).toHaveTextContent()                                                                                                        |
| resumeGame not called on close (screen)                           | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected undefined to be 1 // Object.is equality                                                                                  |
| resumeGame called for a reopened game (screen)                    | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [ 5, 6, 7, 8 ] to deeply equal []                                                                                        |
| guideOpen early return dropped (screen)                           | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [ { action: 'kickoff', …(2) }, …(6) ] to have a length of 1 but got 7                                                    |
| a thrown save left unhandled                                      | useGuidedFirstGame.test.ts                                                     | AssertionError: expected "spy" to not be called at all, but actually been called 1 times (unhandledRejection listener)                            |
| ESC not bound to Pular                                            | guidedGameOverlay.test.tsx liveGameScreenGuidedGame.test.tsx                   | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| a missing target hides the card off-centre (outline drawn at 0,0) | guidedGameOverlay.test.tsx                                                     | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| the close waits on the save and a failed save stops the game      | liveGameScreenGuidedGame.test.tsx                                              | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| trail shown to a done account                                     | liveGameScreenGuidedGameRepeat.test.tsx                                        | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| trail shown on a finished game                                    | liveGameScreenGuidedGameRepeat.test.tsx                                        | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| trail shown on a watched game                                     | liveGameScreenGuidedGameRepeat.test.tsx                                        | Error: expect(element).not.toBeInTheDocument()                                                                                                    |
| finishGuidedGame stores nothing (writes due)                      | getGamePage.test.ts finishGuidedGame.test.ts                                   | AssertionError: expected 'due' to be 'done' // Object.is equality                                                                                 |
| leaving the page stores the trail done                            | useGuidedFirstGame.test.ts                                                     | AssertionError: expected "spy" to not be called at all, but actually been called 1 times                                                          |
| replayGuidedGame sets replay on a due account                     | replayGuidedGame.test.ts                                                       | AssertionError: expected 'replay' to be 'due' // Object.is equality                                                                               |
| replayGuidedGame touches other accounts                           | replayGuidedGame.test.ts                                                       | AssertionError: expected 'replay' to be 'done' // Object.is equality                                                                              |
| Help card ignores a failure                                       | guidedGameReplayCard.test.tsx                                                  | Error: expect(element).toHaveTextContent()                                                                                                        |
| menu Help item's feature dropped                                  | accountMenu.test.tsx                                                           | AssertionError: expected "spy" to be called with arguments: [ 'feature_used', …(1) ]                                                              |
| Help card not on the Help screen                                  | helpScreen.test.tsx                                                            | TestingLibraryElementError: Unable to find an accessible element with the role "heading" and name "Primeira partida guiada"                       |
| tutorial_step_completed sent twice after Voltar                   | useGuidedFirstGame.test.ts                                                     | AssertionError: expected [ Array(5) ] to deeply equal [ Array(4) ]                                                                                |
| replay always false                                               | useGuidedFirstGame.test.ts                                                     | AssertionError: expected [ …(3) ] to deeply equal [ …(3) ]                                                                                        |
| tutorial_shown sent twice under StrictMode                        | useGuidedFirstGame.test.ts                                                     | AssertionError: expected [ Array(2) ] to deeply equal [ [ 'tutorial_shown', { …(2) } ] ]                                                          |
| an event's offDashboard kept                                      | catalogCoverage.test.ts tutorialEvents.test.ts                                 | AssertionError: expected [ 'tutorial_shown' ] to deeply equal []                                                                                  |
| the skips chart dropped                                           | retentionFunnelDashboard.test.ts                                               | AssertionError: expected undefined to be 'Onde pulam a trilha' // Object.is equality                                                              |
| top not clamped when the lit element is off screen                | cardPlacement.test.ts (6 cases, incl. targets at -400, 900, 1500 on 390 × 844) | AssertionError: expected 804 to be less than or equal to 628                                                                                      |
| page scroll not locked                                            | guidedGameOverlay.test.tsx                                                     | AssertionError: expected 'auto' to be 'hidden' // Object.is equality                                                                              |
| overlay root without touch-none/overscroll-contain                | guidedGameOverlay.test.tsx                                                     | Error: expect(element).toHaveClass("touch-none overscroll-contain")                                                                               |
| scroll keys not stopped                                           | guidedGameOverlay.test.tsx                                                     | AssertionError: expected false to be true // Object.is equality                                                                                   |
| Space stopped on a card button too                                | guidedGameOverlay.test.tsx                                                     | AssertionError: expected true to be false // Object.is equality                                                                                   |
| card not placed again on resize                                   | guidedGameOverlay.test.tsx                                                     | AssertionError: expected '360px' to be '366px' // Object.is equality                                                                              |
| snap attribute removed (PLAY/PAUSE)                               | liveGameScreenGuidedGame.test.tsx                                              | Error: expect(received).toHaveTextContent()                                                                                                       |
| speed attribute removed                                           | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [] to deeply equal [ Array(1) ]                                                                                          |
| play_call attribute removed from the caption text                 | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [ <span …(3)>…(1)</span> ] to include <p data-testid="caption-text" …(2)></p>                                            |
| play_call attribute removed from the caption chip                 | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [ <p …(4)></p> ] to include <span …(2)>…(1)</span>                                                                       |
| play_call attribute removed from the empty caption                | playCaption.test.tsx                                                           | Error: expect(element).toHaveAttribute("data-guided-game-target", "play_call") // element.getAttribute("data-guided-game-target") === "play_call" |
| fourth_down attribute removed from the down chip                  | liveGameScreenGuidedGame.test.tsx                                              | AssertionError: expected [] to deeply equal [ <div …(2)></div> ]                                                                                  |
| a repeated finish flips done back to due                          | finishGuidedGame.test.ts                                                       | AssertionError: expected 'due' to be 'done' // Object.is equality                                                                                 |

The last 13 rows come from the review round after the first commit: the card clamped on every
side, the page scroll locked under the trail, the card placed again on resize, every lit element's
attribute asserted on the real screen (T023), and a repeated finish kept `done`.

The removal tests (Profile has no Replay Tutorial, the old files gone) have no behaviour to revert:
the old screen imports `@game/lib/onboarding`, which no longer exists.

**Screen tests (R15)**: the full live game renders in jsdom with the real engine, so the fallback
was not needed.

**Gates (T070)**: `yarn workspace @endzone/website run test` 468 files, 2814 tests passed;
`@endzone/tools` 90 files, 546 tests; `@endzone/database` 9 files, 36 tests; `yarn test:league` 247
files, 1347 tests; `yarn typecheck` and `yarn lint` clean; Prettier clean on every changed file.
`db:check-migrations origin/main` reads committed changes only, so it reports 0 new migrations
until the work is committed; run it again after the commit.

**Not run: needs the owner (shared local stack)**:

- `yarn db:reset` (T005, quickstart 1): never run from this worktree, since the main checkout shares
  the local database. To apply: `yarn db:reset` from `.worktrees/red-129`, then restart the dev
  server.
- T071, quickstart 3 (Orca browser, 1280, 390 and 360, screenshots next to the boards): needs the
  dev server serving this worktree and the reset above. Steps 1 to 9 of quickstart 3 as written.

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup; blocks every story. T005 depends on T003 and T004; T008
  on T004 and T007; T010 on T008 and T009.
- **US1 (Phase 3)**: after Foundational. It builds the hook, the overlay and the wiring US2, US3
  and US5 extend.
- **US2 (Phase 4)** and **US3 (Phase 5)**: after US1 (they extend its screen test, hook and
  overlay); independent of each other.
- **US4 (Phase 6)**: after Foundational only; T045 needs US1's screen test helper (T019).
- **US5 (Phase 7)**: after US1 (the hook sends the events); T058 after T056 and T057.
- **Removal (Phase 8)**: after US4 (the Help card replaces the old "Replay Tutorial" path).
- **Polish (Phase 9)**: after everything.

### Within Each User Story

- Tests first, seen failing; then the code; then the story's run.
- Types and pure functions before hooks; hooks before components; components before the wiring.

### Parallel Opportunities

- Foundational: T003, T006, T007, T009 together.
- US1 tests T011 to T018 together; T023 to T026 and T028 together.
- US2 tests T032 to T034; US3 tests T037 to T039; US4 tests T041 to T045; US5 tests T051 to T054.
- US4 can run beside US2 and US3 once US1's T019 exists.

## Parallel Example: User Story 1

```bash
# The tests, together:
Task: "useGameEngineHeldStart.test.ts in G/lib/gamePlay/"
Task: "holdFirstSnap cases in G/hooks/useCoinTossCeremony/useCoinTossCeremony.test.ts"
Task: "guideOpen cases in G/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts.test.ts"
Task: "cardPlacement.test.ts in G/components/guidedGame/guidedGameOverlay/"
Task: "finishGuidedGame.test.ts in G/server/actions/me/"

# Independent pieces of code, together:
Task: "target attributes in broadcastControls.tsx, playCaption.tsx, scoreboardClock.tsx"
Task: "cardPlacement.ts"
Task: "useGuidedTarget.ts"
Task: "useGuidedGameKeys.ts"
Task: "finishGuidedGame.ts"
```

## Implementation Strategy

### MVP first

1. Setup and Foundational.
2. User Story 1, then stop for the mid-build preview (screenshots next to the boards and the
   plan's Decisions to confirm).
3. User Stories 2 and 3: the trail is safe to ship once it can be skipped and does not repeat.

### Incremental delivery

1. US4 (Help and Rever), US5 (measurement), the removal, the polish.
2. One pull request for the issue; `yarn ci:local` on its pushed head.

## Notes

- Task count: Setup 2, Foundational 8, US1 21, US2 5, US3 4, US4 10, US5 9, Removal 8, Polish 5
  (72 in all).
- Commit after a story or a logical group; never with the old tutorial half removed.
- A failing test that passed before the change is a regression to fix, not a snapshot to update.
