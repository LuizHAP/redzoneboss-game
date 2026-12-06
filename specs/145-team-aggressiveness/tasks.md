---
description: 'Task list for RED-145: team aggressiveness in the game, the coach choice, and the redesigned ESC menu'
---

# Tasks: Team Aggressiveness in the Game, by the Score, with a Coach's Choice, and a Redesigned ESC Menu

**Input**: `specs/145-team-aggressiveness/` (spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md)

**Tests**: required (constitution II). Each phase's tests are written first and seen failing; Phase 7 proves each one fails with its part reverted.

**Conventions**:

- `L/` is `packages/league/src/services/`, `BG/` is `L/backgroundGameSimulation/`, `G/` is `packages/website/game/`, `A/` is `packages/website/lib/analytics/`.
- League tests: `yarn workspace @endzone/league run test <path from packages/league>`. Site and game tests: `yarn workspace @endzone/website run vitest run <path from packages/website>`.
- Follow `docs/STYLE_GUIDE.md`: camelCase folders and files, no `index`, no barrels, types in `types.ts`, components at most 200 lines, hooks 100, services 150. Add no comment that narrates a task or cites an issue key; a comment is only for a non-obvious why.
- Never run the dev server. Browser checks use the app at `localhost:3000/play` in Orca's browser.
- Do not read or quote engine rules into this repository. The engine contract is inputs and outputs only.
- Do not edit the three `package.json` engine lines before T019. Do not touch `docs/archive/`.
- **Waits on T004**: a task that needs the new engine input says so. Everything else can be built and tested before the engine release is out.

## Phase 0: Blocking dependencies (outside this repository's code)

**Purpose**: the order the plan sets (plan.md, Dependencies). No code before T002.

- [x] T001 The owner merges PR #1 "chore: rename the project to redzoneboss-game" into `main` (it is open and `local-ci` is green). Verify with `gh pr view 1 --json state` that it reads `MERGED`.
- [x] T002 Rebase this branch on `main` with zero conflicts. Check `packages/league/package.json`, `packages/tools/package.json` and `packages/website/package.json` read `"@endzone/engine": "npm:@luizhap/redzoneboss-engine@1.0.2"`. Run `export GITHUB_PACKAGES_TOKEN=$(gh auth token)` and `yarn install`. The `specs/145-team-aggressiveness/` folder travels with the branch.
- [x] T003 **In the engine repository, not here** (`~/Documents/Projetos/Pessoal/redzoneboss-engine`): write `specs/145-team-aggressiveness-input/` from [contracts/engineAggressivenessInput.md](./contracts/engineAggressivenessInput.md), build it tests first (the same-seed test and the band tests of the contract), run its full suite, bump the version (provisionally `1.1.0`), tag, and let the engine's CI publish to GitHub Packages. These steps are the engine's own plan and tasks; they are not tracked further here.
- [x] T004 Confirm the version T003 published (`yarn npm info @luizhap/redzoneboss-engine` lists it) and write its number in plan.md under Dependencies. Every "waits on T004" task starts here.

**Checkpoint**: T002 done unblocks Phases 1 and 2 (they need no engine release). T004 unblocks T019 and the tasks that say so.

---

## Phase 1: Setup

- [x] T005 Baseline on the rebased branch: `yarn typecheck`, `yarn workspace @endzone/league run test`, `yarn workspace @endzone/website run vitest run game`. All green; note the counts.
- [x] T006 Record that `BG/__snapshots__/seededLiveGame.week.json` and `BG/__snapshots__/seededCareerInjuries.week.json` are unchanged on the branch (`git diff --stat origin/main -- BG/__snapshots__` is empty). Phase 3 keeps them that way (FR-033).

---

## Phase 2: Foundational (the rule and where the choice lives)

**Purpose**: the pure level function, its tests, and the stored field. Every story reads these.

**CRITICAL**: no story starts before T017.

### Tests first

- [x] T007 [P] Write `L/teamAggressiveness/scoreClockShift.test.ts` first, table-driven, seen failing (FR-007, research D3, D6): every band x bucket x sign (trailing, leading), a tied game in every band is 0, the boundaries (301 and 300 s, 121 and 120 s, a lead of 8 and 9, a lead of 16 and 17, the start of the 3rd and of the 4th quarter), overtime (trailing +2 at any time, leading -1 and -2 at 120 s or less, tied 0), and `quarter` above 5 read as overtime.
- [x] T008 [P] Write `L/teamAggressiveness/startingLevel.test.ts` first (FR-008, research D5): a neutral roster is balanced; a pass-strong roster (strong QB and WRs, weak RB and line) is aggressive; a run-strong roster is conservative; a higher overall nudges toward aggressive and a lower one toward conservative; a missing roster, a missing starter or an empty `starters` is balanced and never throws. Build rosters with `SimulationTeamRoster` literals.
- [x] T009 [P] Write `L/teamAggressiveness/automaticLevel.test.ts` first (FR-006, FR-009, FR-010): trailing by 10 with 4:00 left is aggressive and leading by 10 is conservative for each of the three starting points; tied in the first quarter equals the starting point (two teams with the same profile both balanced: scenario 3); two pass-strong and run-strong teams tied early differ and the pass-strong one is the more aggressive (scenario 4); equal inputs give equal levels; the level depends on the team's own score difference, not on possession.
- [x] T010 [P] Write `L/teamAggressiveness/levelInForce.test.ts` and `gameLevelsView.test.ts` first (FR-011, FR-021, FR-023): the coach's fixed level beats the automatic one even when the score would change it (scenario 2 of story 2); `auto` or no key follows the score; the opponent's side stays automatic when the player's is fixed; `fixed` is true only for a fixed side; a worker with no rosters gives balanced.
- [x] T011 [P] Extend `BG/liveGameStore/situation.test.ts` first (FR-018): a situation with `coachLevels` round-trips through `toSituation` and `parseSituation`; a saved situation without the key still parses and gives a worker with no `coachLevels`; an empty map is not written; `applySituation` clears a stale `coachLevels` from a reused worker; a wrong level value fails the schema.

### Implementation

- [x] T012 [P] Create `L/teamAggressiveness/types.ts`: `AggressivenessLevel`, `CoachChoice`, `TeamLevelView`, `GameLevelsView` (data-model.md).
- [x] T013 [P] Create `L/teamAggressiveness/scoreClockShift.ts`: the band and bucket tables of research D3 and the overtime rule of D6, as a pure function returning `-2..2`. T007 passes.
- [x] T014 [P] Create `L/teamAggressiveness/startingLevel.ts`: the pass and run scores, the overall edge, the two constants (provisional `70` and `3`), and the fallback to balanced. T008 passes.
- [x] T015 Create `L/teamAggressiveness/automaticLevel.ts`: `clamp(startingLevel + scoreClockShift)` as a level, from `(roster, scoreDiff, quarter, timeRemaining)`. T009 passes. Depends on T012 to T014.
- [x] T016 In `BG/liveGameStore/situationSchema.ts` add the optional `coachLevels`; in `BG/liveGameStore/situation.ts` write it in `toSituation` (left out when empty) and clear it in `applySituation` like `seedVariation`; in `BG/types.ts` add `coachLevels?` and `aggressivenessOff?` to `BackgroundGameWorker`. T011 passes. Depends on T012.
- [x] T017 Create `L/teamAggressiveness/levelInForce.ts` and `gameLevelsView.ts` (they read `worker.coachLevels`, `worker.sharedHomeRoster`, `worker.sharedAwayRoster`, the score, `quarter`, `timeRemaining`). T010 passes. Depends on T015 and T016.
- [x] T018 Calibrate the starting point (research D5, spec FR-008): in `L/teamAggressiveness/startingLevel.test.ts` add a test over the 32 real rosters of the test database (`createTestDatabase`, `loadWeekRosters`) that asserts between about 15 % and 35 % of the teams start on each extreme. Adjust only the two constants of T014 until it passes, and write the final values and the measured shares in research.md D5.
- [x] T019 **Waits on T004.** Bump `@endzone/engine` to `npm:@luizhap/redzoneboss-engine@<the version of T004>` in `packages/league/package.json`, `packages/tools/package.json` and `packages/website/package.json`, run `yarn install`, then `yarn typecheck` and `yarn test:league`. Both must stay green with nothing else changed (the new input is optional).

**Checkpoint**: the rule exists, is tested, and the choice has a place to live. Stories can start.

---

## Phase 3: User Story 1 - Teams play differently as the score and the clock change (Priority: P1)

**Goal**: the level reaches the engine on every play the server calls (live, the week's background games, instant games), and the default games change as the spec says while "no level" stays today's game.

**Independent Test**: over many snaps from fixed situations a team trailing by 10 with 4:00 left passes more, goes for it more and punts less than the same team tied; the leader runs more and uses more clock per play; a game with the facade's `aggressiveness: 'off'` is byte-identical to today's.

### Tests first

- [x] T020 [P] [US1] **Waits on T019.** Write `BG/__tests__/levelCalling.integration.test.ts` first (FR-012, FR-014, FR-010, SC-003): spy on the engine's play caller and assert that in a live game, 100 % of the calls (the player's `auto` plays, the opponent's, the week's background games) receive `levelInForce(worker, offense)` as the last argument, that a fixed coach level is the one passed on the player's snaps and never on the opponent's, that each team's own level is used on its own snaps when the offense changes (scenario 7), and that with the facade option `'off'` no level is passed. See it fail before T025.
- [x] T021 [P] [US1] **Waits on T019.** Write `BG/__tests__/levelBands.integration.test.ts` first (FR-003, SC-001, constitution II): with the real engine, call `chooseBackgroundPlay` and run `executePlay` over a large sample from fixed situations. Assert as bands (a margin, never an exact value) that a team trailing by 10 with 4:00 left passes more, tries 4th downs more and punts less than the same team tied, and that a team leading by 10 runs more and uses more clock per play. Include a pass-strong against a run-strong roster tied early (scenario 4). Keep the sample large enough to be stable under the fixed seed. Built without the clock-per-play assertion: through the live path the mean seconds per play did not move with the level (about 24.2 to 24.8 s at every level, within noise), so the clock effect stayed unproven here. T072 proves it in `runningClockSeconds.integration.test.ts`. The trailing-by-10 assertions use two spots, the spec's 4:00 and 10:00 left, because at 4:00 the play caller already goes all in without a level.
- [x] T022 [P] [US1] **Waits on T019.** Write `L/instantGame/instantLevelResolver.test.ts` and `L/instantGame/instantAggressiveness.integration.test.ts` first (FR-013, scenario 6): the resolver gives the trailing team aggressive and the leading team conservative for the situation the engine would pass, from each team's own roster and side; `simulateGame` passes it as `aggressiveness` to `createMatchEngineInstance` (capture the options) and the game still completes and saves.
- [x] T023 [P] [US1] Update `BG/seededLiveGame.test.ts` and `BG/seededCareerInjuries.test.ts` to build the facade with `{ aggressiveness: 'off' }`; their snapshot files stay untouched and must pass byte-identical (FR-002, FR-033, SC-002). Add `BG/seededLiveGameAutomatic.test.ts` with the default mode and its own new snapshot `BG/__snapshots__/seededLiveGame.automatic.week.json`, reviewed once by a reader. Seen failing: the `'off'` option does not exist yet.
- [x] T024 [P] [US1] Write `BG/__tests__/livePlayLevel.integration.test.ts` first (FR-012, FR-031): the play the endpoint returns carries `aggressiveness`, the offense's level at the snap, taken before the play moves the score and the clock; it is the fixed level when the coach fixed one and the automatic level otherwise.

### Implementation

- [x] T025 [US1] **Waits on T019.** In `BG/chooseBackgroundPlay.ts` pass `levelInForce(worker, worker.possession)` as the engine's last argument, after the calibration slot, which stays `undefined` because the live play caller never passed a calibration, in `chooseBackgroundPlay` and `chooseConversionPlay`, and nothing when `worker.aggressivenessOff` is set. T020 and T021 pass.
- [x] T026 [US1] In `BG/backgroundGameSimulationFacade.ts` add the constructor option `aggressiveness?: 'automatic' | 'off'` (default `'automatic'`) and set `worker.aggressivenessOff` where workers are made or loaded (`prepareWeekGame`, `loadLiveWorker`, `rebuildLiveWorker`). A small hunk only (plan, Complexity Tracking). T023 passes.
- [x] T027 [P] [US1] **Waits on T019.** Create `L/instantGame/instantLevelResolver.ts` (the per-snap resolver for two rosters, using `automaticLevel`) and pass it as `aggressiveness` in `L/instantGame/simulateInstantGame.ts` (`simulateGame`; `simulateGameQuick` goes through it). T022 passes.
- [x] T028 [US1] In `BG/types.ts` add `aggressiveness: AggressivenessLevel` to `LivePlayView`, and set it in `playLivePlay` in the facade where `playResponse` is built (before the state moves). T024 passes. Depends on T017.
- [x] T029 [US1] **Waits on T019.** Run `yarn test:league` in full, the simulation and realism suites included, with the automatic levels on. Every NFL reference band must still hold. If one drifts, stop and report it to the owner with the numbers; do not retune a band here.

**Checkpoint**: story 1 holds on its own: the server calls every play at the team's level, and `'off'` is today's game.

---

## Phase 4: User Story 2 - The coach fixes a level and sees the current one (Priority: P2)

**Goal**: the player fixes or releases a level from the menu, the choice survives reload and "Sim to end", the scoreboard shows each team's level with a marker and a one-time notice, and the client's auto-punt follows the server's level.

**Independent Test**: in a live game, fix agressivo in the menu, snap, and see "Agressivo" with the lock on the player's team and the play called at that level; reload, the choice is still there; pick Automático and the board follows the score again.

**Order note**: T050 mounts the control in the menu that T056 (Phase 5) builds. Build T056 before T050; everything else in this phase is independent of Phase 5.

### Tests first

- [x] T030 [P] [US2] Extend `BG/liveGameStore/liveGameStore.test.ts` first: `saveSituation` replaces the situation and leaves `snap`, `answer` and `rosters` as they were.
- [x] T031 [P] [US2] Write `BG/__tests__/coachLevel.integration.test.ts` first (FR-016..020, SC-005): a game starts with no choice (automatic); `setCoachLevel` fixes a level on the player's side only and the opponent's side never changes; the choice is in force on the first play the server has not called yet; `auto` removes it; it survives `readLiveGame` and `finishLiveGame` (a reload and "Sim to end"); it does not change the snap number, so a snap already asked for is still accepted; it answers `appliesFromNextPlay` true when the saved snap is ahead of the client's and false otherwise; two quick changes leave the last one; a finished game and a game with no kickoff are refused (`Game is over`, `Game has not kicked off`).
- [x] T032 [P] [US2] Write `BG/__tests__/liveLevelsView.integration.test.ts` first (FR-023, FR-021): `readLiveGame` of a saved game returns `gameState.aggressiveness` for both teams before any new snap, from the saved rosters, with `fixed` true only for a fixed side; a live game saved before this release (no key) reads as automatic; a played snap's `gameState` carries the levels.
- [x] T033 [P] [US2] Write `G/server/actions/games/setAggressiveness.test.ts` first (FR-019, contracts/setAggressivenessAction.md): the change is visible in `readLiveState`; another player's game is `not_allowed`; a finished game is `game_over`; a game before kickoff is `not_allowed`; an unknown level is `invalid_input`; the opponent's level is never written; `appliesFromNextPlay` both ways. Use the helpers of `playCalled.test.ts` (`openServerTestDatabase`, `teamPlayerForTest`, `teamGameForTest`).
- [x] T034 [P] [US2] Write `G/lib/gamePlay/autoPunt.test.ts` first (FR-015, scenario 8): a table over level (absent, conservative, balanced, aggressive) x distance (2, 3) x yards to the end zone (50, 51): absent, conservative and balanced punt as today; aggressive never auto-punts. In `G/lib/gamePlay/executePlayAsync.test.ts` add: on its own 40, 4th and 8, conservative sends `punt`, aggressive raises the 4th-down prompt (or sends `auto` when "IA decide" is on), and the next-snap prompt check reads the new server level.
- [x] T035 [P] [US2] Add to `G/lib/gamePlay/executePlayAsync.test.ts` and `G/lib/gamePlay/useGameEngineReopen.test.ts` first: the levels from a played snap, from a reopened game and from a catch-up reach the engine state; a state with no levels draws nothing and keeps today's auto-punt.
- [x] T036 [P] [US2] Write `G/hooks/useLevelNotice/useLevelNotice.test.ts` first (FR-022, spec Edge Cases, research D4, D12) with fake timers: one notice for a level that changed with a played snap, naming the team and the new level and the mode; it leaves after 5 s; a second change replaces the first; nothing for the first levels read (reopen, catch-up), for an unchanged level, or for the coach's own change from the choice answer; no repeat on a re-render.
- [x] T037 [P] [US2] Extend `G/components/liveGameUi/broadcastScoreboard/broadcastScoreboard.test.tsx` and write `.../components/aggressivenessChip/aggressivenessChip.test.tsx` first (FR-021, SC-004): each team shows its level, the lock tag shows only for a fixed level, no chip with no levels, the notice text in Portuguese, and on a phone width the level moves to the strip and the score and clock stay in the bar.
- [x] T038 [P] [US2] Write `G/hooks/useAggressivenessChoice/useAggressivenessChoice.test.ts` first (FR-019, edge cases): it calls the action with the held snap; an accepted answer updates the levels and shows the note when `appliesFromNextPlay`; a refusal keeps the old level and sets the Portuguese error; two requests answered out of order apply only the latest; the control is blocked before the kickoff.
- [x] T039 [P] [US2] Write `G/components/liveGameUi/pauseModal/components/aggressivenessControl/aggressivenessControl.test.tsx` and `.../aggressivenessNote/aggressivenessNote.test.tsx` first (FR-027): four choices in the order Automático, Conservador, Equilibrado, Agressivo; the picked one is `aria-checked` and red; the status line "Agora: <nível>" shows the level in force even on Automático; a pending choice shows as waiting, not in force; an error text; the note text; nothing is drawn for a spectator (`userSide` null); disabled before the kickoff.

### Implementation

- [x] T040 [US2] Add `saveSituation(tx, gameId, situation)` to `BG/liveGameStore/liveGameStore.ts` (an update of the situation and `updatedAt` only). T030 passes.
- [x] T041 [US2] In `BG/backgroundGameSimulationFacade.ts` add `setCoachLevel(gameId, side, choice, clientSnap?)` (load the worker with its rosters, lock the game, apply the situation, set or clear `coachLevels[side]`, `saveSituation`, return the view and `appliesFromNextPlay`); add `aggressiveness: gameLevelsView(worker)` to `formatLiveGameState` and to `LiveGameStateView` in `BG/types.ts`; make `rebuildLiveWorker` apply the saved rosters. T031 and T032 pass. Depends on T017, T040.
- [x] T042 [US2] Create `G/server/actions/games/setAggressiveness.ts` per contracts/setAggressivenessAction.md (zod input, `currentWeekGame` for the side and the week, `liveChange` for the refusals) and add the `Game has not kicked off` mapping to `G/server/actions/games/liveChange.ts`. T033 passes. Depends on T041.
- [x] T043 [P] [US2] Create `G/lib/aggressiveness/levelLabels.ts`: the Portuguese labels (Conservador, Equilibrado, Agressivo, Automático) used by the menu and the scoreboard.
- [x] T044 [US2] Client state (FR-023, FR-024): add `aggressiveness?` to `ServerGameState` in `G/lib/gamePlay/serverGameState.ts`; return it from a played snap in `G/lib/gamePlay/executeBackendPlay.ts`; add `aggressiveness: GameLevelsView | null` (initial `null`) to `GameLiveState` in `G/lib/gamePlay/types.ts` and `engineState.ts`; store it in `executePlayAsync.ts`, `reopenedGame.ts` (also used by `catchUpLiveGame.ts`); expose `applyAggressiveness(view)` from `useGameEngine.ts` and the provider with no logic of its own. T035 passes.
- [x] T045 [US2] Create `G/lib/gamePlay/autoPunt.ts` (`shouldAutoPunt(yardsToGo, distance, level)`) and use it at both places of `executePlayAsync.ts` that hold the rule (the snap, and the next-snap prompt check), reading the user team's level from the server's levels. T034 passes. Depends on T044.
- [x] T046 [US2] Create `G/lib/aggressiveness/saveAggressivenessChoice.ts` (the client call through `callGameAction`, with the held snap) and `G/hooks/useAggressivenessChoice/useAggressivenessChoice.ts` (pending, error, note, request counter, latest answer wins). The event of Phase 6 is added in T063. T038 passes. Depends on T042, T044.
- [x] T047 [P] [US2] Create `G/hooks/useLevelNotice/useLevelNotice.ts` (compares successive levels that come with played snaps; 5-second timer; latest replaces earlier). T036 passes. Depends on T044.
- [x] T048 [US2] Scoreboard (FR-021, FR-022): create `.../broadcastScoreboard/components/aggressivenessChip/aggressivenessChip.tsx` (three bars, label, lock tag), `.../levelNotice/levelNotice.tsx`, `.../levelStrip/levelStrip.tsx` (phone); edit `scoreboardTeam.tsx`, `broadcastScoreboard.tsx` and `types.ts`; pass the levels and the notice from `G/components/liveGameUi/broadcastMain/broadcastMain.tsx`. Broadcast tokens only. T037 passes. Depends on T043, T047.
- [x] T049 [P] [US2] Create the control and the note: `G/components/liveGameUi/pauseModal/components/aggressivenessControl/aggressivenessControl.tsx` (a radio group, 2x2 on a phone, 44 px targets, selected in `bg-broadcast-live`, the status line) and `.../aggressivenessNote/aggressivenessNote.tsx`. T039 passes. Depends on T043.
- [x] T050 [US2] Mount the control above the tabs of the menu and wire `useAggressivenessChoice` through `useLiveGameBroadcast` and `BroadcastOverlays` (`pendingChoice`, `startsNextPlay`, `userSide`, `canChangeAggressiveness`). Depends on T046, T049 and T056. Built before T056: the control and the note are mounted through a new `aggressivenessSlot` prop of the current `pauseModal.tsx`, above its tabs; T056 keeps that slot in the rebuilt shell. `heldSnap` was added to the engine actions for the held snap, and the kickoff answer now stores the levels so the control works before the first snap.

**Checkpoint**: stories 1 and 2 hold together: the coach can fix a level and the board and the engine follow it.

---

## Phase 5: User Story 3 - The ESC menu looks like the live screen and speaks Portuguese (Priority: P3)

**Goal**: the menu in the broadcast look, in Portuguese, under 200 lines per file, with its tabs and behaviour intact, and a "Menu" button for phones.

**Independent Test**: open the menu with ESC and see "Pausa", "Jogadas", "Estatísticas", "Decisões", "IA decide" in the broadcast look; at 360 px open it with the "Menu" button and see it fit in both themes.

### Tests first

- [x] T051 [P] [US3] Rewrite `G/components/liveGameUi/pauseModal/pauseModal.test.tsx` first (FR-025, FR-026, scenarios 1 to 6): the title `Pausa`, the three Portuguese tabs, the "IA decide" switch (flipping it behaves as the old "AI: ON/OFF" button: `toggleAiDecisionMaker` and the `live_coach_decides_toggled` event), the empty state and the footer in Portuguese; each tab shows today's content; it opens on `Decisões` for a pending 4th-down prompt and on `Estatísticas` otherwise; ESC or a click outside closes and resumes, but does not resume while a decision is pending; the tab click still sends `feature_used` with `live.pause_menu_tab`; no English text of its own remains.
- [x] T052 [P] [US3] Write small tests first for the new pieces under `G/components/liveGameUi/pauseModal/components/`: `pauseHeader`, `aiDecidesSwitch`, `pauseTabs`, `pauseTabPanels`, `pauseFooter` (one `*.test.tsx` each: Portuguese text, roles, the tab content mounted only for the active tab).
- [x] T053 [P] [US3] Write `G/hooks/useLiveGameBroadcast/useBroadcastUiState.test.ts` and extend the `useGameKeyboardShortcuts` tests first (research D14): `openPauseMenu('esc' | 'button')` pauses a running game and asks the menu to open, only asks when already paused, and the 4th-down auto-open still opens it unless "IA decide" is on.
- [x] T054 [P] [US3] Write `G/components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.test.tsx` first (FR-028): the `MENU` button shows when not in the ceremony and not final, calls `onOpenMenu`, has a 44 px target on a phone, and is absent when `onOpenMenu` is not given.
- [x] T055 [P] [US3] Extend `G/components/liveGameUi/liveGameBroadcast.test.tsx` first (FR-028, FR-030, scenario 5): tapping `MENU` opens the same menu as ESC, the game pauses while it is open and resumes on close; the menu fits a 360 px wide container in the light and the dark class.

### Implementation

- [x] T056 [US3] Split and restyle the menu (FR-025, FR-029, research D15, D16): create `G/components/liveGameUi/pauseModal/types.ts` and the pieces `pauseHeader`, `aiDecidesSwitch`, `pauseTabs`, `pauseTabPanels`, `pauseFooter` under `pauseModal/components/<name>/<name>.tsx`; make `pauseModal.tsx` the shell (overlay, tab state, close and resume) at most 200 lines; broadcast tokens, Portuguese copy of contracts/pauseMenuUi.md, a slot above the tabs for the "IA decide" switch and the control. The tab contents are the same components with no change. T051 and T052 pass.
- [x] T057 [US3] Add `openPauseMenu(trigger)` to `G/hooks/useLiveGameBroadcast/useBroadcastUiState.ts` (what ESC does today: pause if playing, then ask the menu to open; the trigger is kept for the event of T063); call it from `G/hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts` (`'esc'`) and the auto-open in `useGameKeyboardShortcuts.ts` (`'fourth_down'`); keep both hooks under 100 lines. T053 passes.
- [x] T058 [US3] Add the `MENU` button: `onOpenMenu?` in `G/components/liveGameUi/broadcastFieldCard/types.ts`, the button in `broadcastControls.tsx` (quiet style, `data-testid="open-menu-button"`), the prop through `broadcastMain.tsx`, and the wiring in `G/components/liveGameUi/liveGameBroadcast.tsx` (`openPauseMenu('button')`, hidden for a spectator). T054 and T055 pass. Depends on T057.

**Checkpoint**: the menu is rebuilt and reachable on a phone; with T050, the control sits in it.

---

## Phase 6: User Story 4 - The owner sees how coaches use the control (Priority: P3)

**Goal**: the events and the three charts of the spec's Measurement section.

**Independent Test**: open the menu, fix a level and go back to automatic in a test and see the events with their properties; `catalogCoverage.test.ts` passes.

### Tests first

- [ ] T059 [P] [US4] Update `G/server/actions/games/playCalled.test.ts` first (FR-031, scenario 3): every `play_called` read with `serverEventsForTest('play_called')` has `aggressiveness` equal to the offense's level, fixed or automatic; none for a replay or the rest simulated, as today. Seen failing. Run `A/dashboards/catalogCoverage.test.ts` after adding the events without the charts and see it fail (a new event on no chart).
- [x] T060 [P] [US4] Add to `G/hooks/useAggressivenessChoice/useAggressivenessChoice.test.ts` and to `G/components/liveGameUi/liveGameBroadcast.test.tsx` first (mock `@/lib/analytics/trackEvent`): exactly one `live_aggressiveness_changed` per accepted change with `from`, `to`, `mode`, `level`, `quarter`, `score_diff` (the player's team's), none for a refusal; exactly one `live_pause_menu_opened` per opening with `trigger` `esc`, `button` or `fourth_down`.

### Implementation

- [x] T061 [P] [US4] Add the two events and `aggressiveness` on `play_called` to `A/eventProperties.ts`, and the two entries to `A/eventCatalog.ts` (contracts/analyticsEvents.md).
- [x] T062 [US4] In `G/server/actions/games/playSnap.ts` send `aggressiveness: played.play.aggressiveness` with `play_called`. T059 passes for the property. Depends on T028, T061.
- [x] T063 [US4] Send `live_aggressiveness_changed` from `useAggressivenessChoice.ts` when the action answers `ok` (never for a refusal), and `live_pause_menu_opened` from one small effect that sees the menu go from closed to open, with the trigger T057 kept. T060 passes. Depends on T046, T057, T061.
- [x] T064 [P] [US4] Create `A/dashboards/aggressivenessCharts.ts` with the three charts of contracts/analyticsEvents.md (Portuguese names and descriptions) and spread it into `ENGAGEMENT_DASHBOARD` in `A/dashboards/engagementDashboard.ts`. `catalogCoverage.test.ts` passes. Depends on T061.

**Checkpoint**: all four stories work; the owner can read the events once `/sync-dashboards` runs after the merge.

---

## Phase 7: Polish and cross-cutting

- [x] T065 (each test had its revert check in its phase; the review fixes in d785b6ed were revert-checked too) Revert check per test (constitution II, CLAUDE.md bug-fix policy). For each test written in T007 to T011, T020 to T024, T030 to T039, T051 to T055, T059 and T060, revert only the change it covers and see that test fail, then restore and see it pass. Run each test command in its own process group and kill the group on a timeout (`Popen(cmd, start_new_session=True)` then `os.killpg`); afterwards run `ps -axo pid,ppid,etime,command | grep "node (vitest"` and kill any vitest whose PPID is 1. A test that passes both ways is rewritten.
- [x] T066 (suites, typecheck, lint and prettier green on 3c77fb06 by the verifier; the pre-push hook reruns `yarn test` on the final head) Full suites on the final code: `yarn test` (every touched workspace: league and website), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`. Confirm `BG/__snapshots__/seededLiveGame.week.json` and `seededCareerInjuries.week.json` have no diff (FR-033) and that `catalogCoverage.test.ts` and `noRawCapture.test.ts` pass.
- [x] T067 Limits and hygiene: every new or changed component is at most 200 lines, hooks 100, services 150 (`wc -l`), except the facade's recorded exception; no `index` file, no barrel; no English text of its own in the menu; no comment that narrates the change. The diff maps every hunk to an FR (constitution I). Prettier on `specs/145-team-aggressiveness`.
- [x] T072 [US1] (FR-034, owner decision 2026-12-06) Find where the live path sets a play's `timeElapsed` when the clock runs (the path `playLivePlay`/`playBackgroundPlay` use), and make it follow `levelInForce(worker, offense)`: fewer seconds for aggressive, more for conservative, unchanged for balanced and when `worker.aggressivenessOff` is set; keep it inside the period and inside plausible bounds. Test first: over many seeded snaps from a fixed running-clock situation, a leader on conservador uses more seconds per play than tied, a trailer on agressivo fewer, each by a margin from the sample (no exact values); the old seeded snapshots stay byte-identical. Record the seconds chosen in research.md. Restore T021's clock assertion that was dropped in Phase 3 if it now holds.
- [ ] T068 Run `quickstart.md` in Orca's browser at `localhost:3000/play`: desktop and 360 / 390 phone, light and dark theme, against the three artboards. Save screenshots next to each board. A difference from a board is either listed in plan.md's Artboard fidelity with its reason or fixed.
- [ ] T069 Show the owner a preview once story 2 works (after T050): screenshots of the scoreboard and the menu next to the artboards, and the open decisions (plan.md, research.md "Open points": the notice and the coach's own change, the starting-point constants, the new seeded snapshot).
- [ ] T070 Pull-request hand-off (constitution, Development Workflow 7): title `RED-145: Agressividade do time durante o jogo, pelo placar e com opção de mudar, e redesign do menu do ESC`, body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations: none). After the PR is pushed run `yarn ci:local` on its head. The owner decides the Home highlight proposed in the spec.
- [ ] T071 After the merge, `/finish-issue RED-145` confirms the spec holds the issue text and runs `/sync-dashboards` (the merge changes the analytics); then check the three charts answer in Redzone's PostHog (SC-007).

---

## Dependencies and execution order

### Phase dependencies

- **Phase 0**: T001 then T002 (this repository); T003 then T004 (the engine). The two lines are independent until T019.
- **Setup (Phase 1)** needs T002. **Foundational (Phase 2)** needs Phase 1 and blocks every story. T019 inside it needs T004.
- **Stories** need T017 (the rule and the stored field). US1 also needs T019 for its engine-facing tasks (T020, T021, T022, T025, T027, T029). US2, US3 and US4 need no engine release.
- **Order of work**: Phase 2, then US1 (what needs no engine first: T023, T024, T026, T028), US3's T056 before US2's T050, then US2, US3, US4, Polish. T069 is the mid-build checkpoint with the owner.

### Within each story

- Tests first, seen failing, then the implementation.
- Types and the rule before the facade; the facade before the action; the action before the client call; state before components; components before their mount.

### Parallel opportunities

- T007 to T011 (different test files); T012, T013, T014 (different files).
- In US1: T020 to T024 together; T027 beside T025.
- In US2: T030 to T039 together; T043, T047, T049 beside the server work.
- In US3: T051 to T055 together. In US4: T059 and T060, T061 and T064.
- US2, US3 and US4 can go to different hands once T017 is done, except T050 (needs T056) and T063 (needs T046 and T057).

---

## Task count

| Phase                         | Story | Tasks  | Of which wait on the engine release (T004) |
| ----------------------------- | ----- | ------ | ------------------------------------------ |
| 0 Blocking dependencies       | -     | 4      | T003 is the engine's own work              |
| 1 Setup                       | -     | 2      | none                                       |
| 2 Foundational                | -     | 13     | T019                                       |
| 3 The level in the game       | US1   | 10     | T020, T021, T022, T025, T027, T029         |
| 4 Coach choice and scoreboard | US2   | 21     | none                                       |
| 5 The ESC menu                | US3   | 8      | none                                       |
| 6 Measurement                 | US4   | 6      | none                                       |
| 7 Polish                      | -     | 7      | none                                       |
| **Total**                     |       | **71** |                                            |

## Implementation strategy

1. T001 and T002, then Phases 1 and 2 (the rule, the stored field, calibrated) while the engine release is built in T003.
2. US1's tasks that need no engine (T023, T024, T026, T028), then, once T004 and T019 are done, the engine-facing ones and T029.
3. T056 (the menu shell), then US2 whole, then T069: show the owner the first working screen before going on.
4. US3's rest, US4, then Polish. Stop at any checkpoint to validate that story alone.
