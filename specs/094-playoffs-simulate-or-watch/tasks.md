# Tasks: Playoffs without your team: simulate the rest or watch the games

**Input**: Design documents from `specs/094-playoffs-simulate-or-watch/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: required by the constitution (principle II). Every rule ships with a test that asserts
what is persisted or what the player sees; each test is shown failing before its implementation.

**Organization**: by user story (spec.md). Paths are from the repository root; `league/` is
`packages/league/src/`, `website/` is `packages/website/`, `shared/` is `packages/shared/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US6 from spec.md

---

## Phase 1: Setup

- [x] T001 Run `yarn test` and `yarn typecheck` in `.worktrees/red-94` on the untouched branch and
      note any test that already fails, so later failures are not blamed on this feature (ran
      while the first edits were already in: its only failures were those edits; main e18bc4b8 had
      a green `local-ci`)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the decided-round path (research R1, R2, R9), the card's choices (R4) and the
analytics types the actions send.

### Deciding a playoff round

- [x] T002 Make the live game to leave out optional in `decideWeekGames` (`live.gameId` may be
      absent: decide every `scheduled` game of the week) in
      `league/services/backgroundGameSimulation/decideWeekGames/decideWeekGames.ts`; the live
      kickoff's call is unchanged
- [x] T003 Test `decideRoundGames` first, in
      `league/services/season/decideRoundGames/decideRoundGames.test.ts` (PGlite): a playoff week's
      scheduled games become `in_progress` with their decided plays saved; deciding the same games
      twice from the same rosters gives identical rows (scores, ordinals, `elapsed_start`); a
      second call on an already decided week changes nothing; games of another week are untouched
- [x] T004 Implement `decideRoundGames(db, { seasonId, week }, weekPlayer)` in
      `league/services/season/decideRoundGames/decideRoundGames.ts` (+ `types.ts`): decide outside
      a transaction with `decideWeekGames`, then `saveDecidedPlays` in one transaction
- [x] T005 Test the advance first, in `league/services/season/advanceSeasonWeek.test.ts`: with a
      week player, a playoff week whose games are `scheduled` is decided, revealed to the end and
      closed, its results equal to deciding the same games directly; a regular-season week and a
      call without a week player behave as today
- [x] T006 Add `weekPlayer?: WeekGamePlayer` to `AdvanceSeasonWeekRequest` in
      `league/services/season/types.ts` and call `decideRoundGames` before `revealWeekToEnd` in
      `league/services/season/advanceSeasonWeek.ts` for a playoff week with no live game row in
      progress (keep the file under 150 lines: the check lives in `decideRoundGames` or a helper)
- [x] T007 Test the reveal lock first, in
      `league/services/backgroundGameSimulation/revealWeekGames/revealWeekToEnd.test.ts`: after a
      partial reveal of a decided week, `revealWeekToEnd` copies every remaining play into `plays`
      exactly once and finalizes every game once (no duplicate `plays` rows, team records counted
      once); PGlite has one connection, so assert the outcome, not two concurrent transactions
      (memory: postgres test traps)
- [x] T008 Lock the season row (`select … for update`) inside `revealWeekToEnd` before revealing,
      in `league/services/backgroundGameSimulation/revealWeekGames/revealWeekToEnd.ts`

### The site's advance

- [x] T009 [P] Add `via: 'card' | 'simulate_rest' | 'watch'` to `week_advanced`, and the
      `playoff_watch_opened` / `playoff_watch_ended` properties, in
      `website/lib/analytics/eventProperties.ts`, with their descriptions in
      `website/lib/analytics/eventCatalog.ts`; add `central.simulate_rest` and `central.watch_games`
      to `website/lib/analytics/featureCatalog.ts` (contracts/analytics.md)
- [x] T010 Test first in `website/game/server/actions/season/advanceWeek.test.ts`: `via` defaults to
      `'card'` and reaches `week_advanced`; a playoff week without the player's game is decided by
      the week player (its games end with decided plays, not the instant simulation)
- [x] T011 Add `via` to the input and pass `liveGameFacade().weekGamePlayer` in
      `website/game/server/actions/season/advanceWeek.ts`
- [x] T012 Test first in `website/game/hooks/useAdvanceToNextWeek/advanceWeekFlow.test.ts`: a
      playoff game (`playoffRound` set) is never sent to `simulateGame`; regular-season games still
      are
- [x] T013 Keep only `playoffRound === null` games in what `runAdvanceWeekFlow` hands to
      `simulateRemainingGames`, in `website/game/hooks/useAdvanceToNextWeek/advanceWeekFlow.ts`
      (add `playoffRound` to `WeekGameSummary` in `types.ts` and to the callers that build it:
      `hqPage.tsx`, the live game's post-game advance)

### Who gets the choices

- [x] T014 [P] Add `playoffChoices: { simulateRest: boolean; watch: boolean } | null` to
      `HubWeekCard` in `shared/types/hub.ts`
- [x] T015 [P] Test `playoffChoicesOf` first, one case per row of contracts/weekCard.md, in
      `league/domains/hub/playoffChoices/playoffChoices.test.ts`
- [x] T016 Implement `playoffChoicesOf` in `league/domains/hub/playoffChoices/playoffChoices.ts`
      (+ `types.ts`) and set it in `league/domains/hub/buildWeekCard/buildWeekCard.ts`; extend
      `buildWeekCard.test.ts` with a playoff week after a loss (both choices) and a 1 seed's bye
      (watch only)

### Deterministic playoff ids (research R11)

- [x] T017 Test first in `league/services/season/stages/playoffGameId.test.ts`: the same season,
      round and matchup always get the same game id, a different matchup or season another, and
      every id is a valid UUID
- [x] T018 Derive the ids with `uuidv5` in `league/services/season/stages/playoffGameId.ts`, used by
      `insertRound.ts`
- [x] T019 [P] Add `snapshotTestDatabase()` (a `dumpDataDir` of the open test database) and a
      `from` option to `createTestDatabase` in `packages/database/src/testing/testDatabase.ts`
      (+ `types.ts`), for T057's three copies of one season

**Checkpoint**: the league decides every playoff game without the player's team once, the card
knows who may choose; nothing new is visible yet.

---

## Phase 3: User Story 1 - Simulate the rest in one click (P1) 🎯 MVP

**Goal**: one press plays every remaining round and lands on the season-complete card with the full
bracket.

**Independent Test**: a career whose team lost in the Wild Card; one press of **Simulate the rest**
shows the season-complete card and the bracket with no further click.

- [x] T020 [P] [US1] Test `useSimulateRest` first in
      `website/game/hooks/useSimulateRest/useSimulateRest.test.ts` (mock `advanceWeek`): it calls
      the advance once per round with `via: 'simulate_rest'` and the week each answer names, shows
      "Playing the <round>..." per call, stops on `season_completed` and refreshes the Central, and
      ignores a second press while running
- [x] T021 [US1] Implement `useSimulateRest` in
      `website/game/hooks/useSimulateRest/useSimulateRest.ts` (+ `simulateRestLoop.ts`, `types.ts`;
      hook ≤ 100 lines), round names from `roundOfWeek` and `ROUND_NAMES`
- [x] T022 [P] [US1] Test the card first in `website/game/components/hq/weekGameCard/weekGameCard.test.tsx`:
      with `playoffChoices` both buttons show above the advance; only **Watch the games** on the 1
      seed's bye; none without `playoffChoices`; while the shortcut runs every button is disabled
      and the progress shows; each press sends `feature_used`
- [x] T023 [US1] Create `PlayoffChoicesAction` in
      `website/game/components/hq/weekGameCard/components/playoffChoicesAction/playoffChoicesAction.tsx`
      (+ `types.ts`) and render it from `weekGameCard.tsx` (`types.ts` gains the shortcut's props)
- [x] T024 [US1] Wire `useSimulateRest` in `website/game/components/hq/hqPage/hqPage.tsx` and pass
      it through `hqContent` to the card (`cardActions`)
- [x] T025 [P] [US1] Test `SeasonBracket` first in
      `website/game/components/hq/seasonBracket/seasonBracket.test.tsx`: every round's matchups and
      scores, the player's team highlighted
- [x] T026 [US1] Create `SeasonBracket` (an HQ block wrapping `BracketGrid`) in
      `website/game/components/hq/seasonBracket/seasonBracket.tsx`; render it in `hqContent.tsx`
      when a bracket is given
- [x] T027 [US1] Read `getPlayoffBracket(season.id)` in `website/app/play/dashboard/page.tsx` when
      the hub's season is `completed`, and pass it through `DashboardScreen` and `HqPage` to
      `HqContent`; test it in `website/game/screens/dashboardScreen/dashboardScreen.test.tsx`

**Checkpoint**: US1 works end to end; stop and preview it with the owner (screenshots of the card
and the season-complete Central).

---

## Phase 4: User Story 2 - Watch the round, Brasfoot style (P1)

**Goal**: the round screen with every game on one fast clock, the scoring feed and the touchdown
hold.

**Independent Test**: with the team out and the Super Bowl as the round, **Watch the games**
follows it to the final on the round screen; the final and every scoring play match what is saved.

### League

- [x] T028 [P] [US2] Define `WatchedRound` and its game line and scoring entry in
      `league/services/watchGame/types.ts` (contracts/watchActions.md)
- [x] T029 [US2] Test `roundState` first in `league/services/watchGame/roundState.test.ts`: each
      game's line follows its last revealed play (score, quarter, clock, possession, status);
      `revealedUntil` is the latest revealed `elapsed_start` + 1; `endsAt` includes overtime; the
      feed lists touchdowns and field goals in clock order with team, quarter, time and description
- [x] T030 [US2] Implement `roundState(db, week, since)` in `league/services/watchGame/roundState.ts`
- [x] T031 [US2] Test `revealRoundTo` first in `league/services/watchGame/revealRoundTo.test.ts`:
      revealing to a clock moves every game together; an `until` at or behind `revealedUntil`
      reveals nothing; revealing to `endsAt` finalizes every game once; the answer's `scoring` holds
      only what this call revealed
- [x] T032 [US2] Implement `revealRoundTo(db, week, until)` in
      `league/services/watchGame/revealRoundTo.ts` (one transaction, season row locked, then
      `revealWeekGames` and `roundState`)
- [x] T033 [US2] Test `openWatchRound` first in `league/services/watchGame/openWatchRound.test.ts`:
      scheduled games get decided; a completed week advances (`via` passed back to the caller) and
      the next round is decided; a completed Super Bowl answers `seasonComplete`; a new round the
      player's team plays in is refused
- [x] T034 [US2] Implement `openWatchRound(db, { seasonId, week, teamId }, weekPlayer)` in
      `league/services/watchGame/openWatchRound.ts`

### Site

- [x] T035 [US2] Add `watchRound` and `watch(gameId)` to `website/game/navigation/gamePaths.ts`
- [x] T036 [US2] Test the round actions first in
      `website/game/server/actions/watch/watchRoundActions.test.ts`: the guard (not out, wrong week,
      other career → `not_allowed`); `watchRound` sends `playoff_watch_opened` (`view: 'round'`,
      `joined`) and `week_advanced` (`via: 'watch'`) when it advanced; `watchTick` and
      `watchRoundToEnd` send `playoff_watch_ended` once, with `ended_by`
- [x] T037 [US2] Implement `watchRound`, `watchTick` and `watchRoundToEnd` in
      `website/game/server/actions/watch/` (one file each, a shared guard in `watchGuard.ts`)
- [x] T038 [US2] Create the round page `website/app/play/watch/page.tsx`: it reads the hub (the
      card's `playoffChoices.watch`) and redirects to the Central when not allowed; the screen opens
      the round with `watchRound`, so the page read changes nothing
- [x] T039 [P] [US2] Test `useRoundClock` first in
      `website/game/hooks/useRoundClock/useRoundClock.test.ts` (fake timers, mocked actions): a tick
      every 500 ms moving 15 game seconds at ×1 (×0.5 and ×2 scale it); a touchdown holds the next
      tick 2.5 s and a field goal 1.2 s; pause stops ticks; skip calls `watchRoundToEnd`; it stops
      when the round is complete; a failed tick pauses with a retry
- [x] T040 [US2] Implement `useRoundClock` in `website/game/hooks/useRoundClock/` (hook ≤ 100 lines,
      pacing constants and hold rules in `roundPace.ts`)
- [x] T041 [P] [US2] Test the round screen first in
      `website/game/screens/watchRoundScreen/watchRoundScreen.test.tsx`: a row per game with marks,
      score, quarter and clock, ball on the possession side, FINAL when done; the feed newest
      first; the controls; at the round's end **Watch the <next round>** only when the season goes
      on and the team is not in it, **Simulate the rest** only when the card would offer it, **Back
      to the Central**
- [x] T042 [US2] Build `WatchRoundScreen` in `website/game/screens/watchRoundScreen/` with
      `components/roundGameRow/`, `components/scoringFeed/`, `components/roundControls/`,
      `components/roundEndChoices/` (each ≤ 200 lines, types in `types.ts`), two columns from `md`
      up and one on a phone; check it in light and dark themes
- [x] T043 [US2] Make **Watch the games** on the card navigate to `gamePaths.watchRound` in
      `playoffChoicesAction.tsx`

**Checkpoint**: preview the round screen with the owner (a running Wild Card round, a touchdown
hold, the round's end) before US3.

---

## Phase 5: User Story 3 - Open one game of the round (P2)

**Goal**: any game of the round on the live broadcast, read-only, and back to the round.

**Independent Test**: open a Wild Card game at halftime, follow it a quarter, go back: the round
moved with it and the game's play-by-play holds every play from kickoff.

- [x] T044 [P] [US3] Test `watchedPlayViews` first in
      `league/services/watchGame/watchedPlayViews.test.ts`: decided rows sharing an `elapsed_start`
      become one play and its follow-ups; paths come from `playPathOf` with the row's fields;
      highlights are kept
- [x] T045 [US3] Implement `watchedPlayViews` in `league/services/watchGame/watchedPlayViews.ts` and
      `WatchedPlays` in `types.ts`
- [x] T046 [US3] Test `revealWatchedPlays` first in
      `league/services/watchGame/revealWatchedPlays.test.ts`: the next snap reveals the week up to
      its start (the other games move too); a stale `ordinal` reveals nothing and answers the plays
      after it; to-end reveals up to the game's final; a final game answers `nextOrdinal: null`
- [x] T047 [US3] Implement `revealWatchedPlays` in `league/services/watchGame/revealWatchedPlays.ts`
- [x] T048 [US3] Test and implement `watchSnap` and `watchToEnd` in
      `website/game/server/actions/watch/` (guard; `playoff_watch_ended` with `view: 'game'`)
- [x] T049 [US3] Create `website/game/server/data/games/getWatchGamePage.ts` (guard, teams, stadium,
      revealed plays, state, week, next snap) and `website/app/play/watch/[gameId]/page.tsx`
      (sends `playoff_watch_opened` with `view: 'game'`; a `scheduled` game redirects to the round)
- [x] T050 [P] [US3] Test `useSpectatorEngine` first in
      `website/game/lib/spectator/useSpectatorEngine.test.ts`: it opens on the revealed plays,
      calls `watchSnap` at the live pace per speed and highlight, applies a stale answer without
      duplicating plays, skip calls `watchToEnd`, a failure pauses with a retry
- [x] T051 [US3] Implement `useSpectatorEngine` (modules under 100 lines) and
      `SpectatorPlayProvider` (the five contexts `GamePlayProvider` publishes) in
      `website/game/lib/spectator/`; reuse `getPlayDelay` and `replayLength`; do not touch
      `useGameEngine`
- [x] T052 [US3] Add the spectator mode to `LiveGameBroadcast`
      (`website/game/components/liveGameUi/liveGameBroadcast.tsx`, `broadcastMain`,
      `broadcastOverlays`, `broadcastControls`, the final modal): keep play/pause and speed; **Skip
      to end**, **Simulate the rest**, **Back to the round**; no tactical prompts, coach toggle,
      decision toasts, FAST SIM, coin toss scene or deciding shortcuts; test it in
      `liveGameBroadcast.test.tsx`
- [x] T053 [US3] Build `WatchScreen` in `website/game/screens/watchScreen/watchScreen.tsx` and make
      a round row still in progress open `gamePaths.watch(id)` in `roundGameRow.tsx`

Built differently from T047–T052 (2026-10-26): instead of a separate spectator provider, the live
engine plays a watched game with `userTeamId: null` and `watchedGames.ts` routing its actions to
`watchSnap` / `readWatchState`. The owner then dropped FAST SIM and skip-to-end from an opened game,
so `watchToEnd` was removed, and asked to split `executeBackendPlay.ts`
(`requestSnap`, `backendPlayEvents`, `fallbackPlayDescription`, `periodLabel`).

**Checkpoint**: preview one opened game and the way back with the owner.

---

## Phase 6: User Story 4 - Leave mid-round without breaking the season (P2)

**Independent Test**: leave a round at halftime, simulate the rest from the Central; every game ends
at the result it was heading to, counted once.

- [x] T054 [US4] Test in `league/services/watchGame/leaveMidRound.test.ts`: reveal a round to
      halftime, then `advanceSeasonWeek`; every game's final equals its decided final row, team
      records count each game once, `plays` holds no duplicate
- [x] T055 [US4] Test reopening in `website/game/server/data/games/getWatchGamePage.test.ts` (a
      game) and `league/services/watchGame/leaveMidRound.test.ts` (the round): a half-watched round opens at its clock with its feed; a finished
      round and a finished game open on their finals and change nothing
- [x] T056 [US4] Fix whatever T054–T055 expose (expected: nothing beyond Phases 2–5; record the
      outcome in this task). Outcome: T054–T055 passed with nothing to fix.

---

## Phase 7: User Story 5 - Same season whatever the path (P1)

**Independent Test**: the same career finished three ways ends with the same playoffs.

- [x] T057 [US5] Write the season-equality test in
      `league/services/season/playoffPaths.test.ts`: from one regular season ended on PGlite, copy
      the state three times and finish the playoffs (a) round by round with the week player, (b) as
      the shortcut does (the same calls in a loop), (c) watching every round with `revealRoundTo` in
      15-second steps then advancing; compare every playoff game's teams and score, every team's
      `playoff_finish`, the champion and `season_completed`'s payload
- [x] T058 [US5] Test that the next season starts the same after each path (same schedule and
      offseason changes) in the same file

---

## Phase 8: User Story 6 - A failure leaves a usable season (P2)

**Independent Test**: a failing conference-championship advance stops the shortcut there; the retry
finishes the season.

- [x] T059 [US6] Test in `website/game/hooks/useSimulateRest/useSimulateRest.test.ts`: a failed
      advance stops the loop, shows the failure with **Try again**, and the retry continues from the
      season's current week to `season_completed`; an "already closed" refusal refreshes and stops
      without a failure
- [x] T060 [US6] Test in `league/services/season/advanceSeasonWeek.test.ts`: an error inside the
      stage transaction leaves the round open and the season at that week (the previous rounds
      closed), and the next advance succeeds
- [x] T061 [US6] Show the failure block with **Try again** in `playoffChoicesAction.tsx` (copy "The
      playoffs did not finish advancing.") and implement the retry and "already closed" handling in
      `useSimulateRest`

---

## Phase 9: Polish & Cross-Cutting Concerns

- [x] T062 Measurement (constitution VI): the three charts of contracts/analytics.md in
      `website/lib/analytics/dashboards/engagementDashboard.ts`; `catalogCoverage.test.ts` green;
      `/sync-dashboards` after the merge
- [x] T063 [P] Check every new or touched file against the size limits (components 200, services
      150, hooks 100) and the style guide (camelCase, no index, types in `types.ts`, no barrel);
      `executeBackendPlay.ts` was already 298 lines before this feature (+6 for the routing)
- [x] T064 Run the quality gates at the tip: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn prettier --check .`
- [x] T065 Run quickstart.md's manual scenarios in the local stack from this worktree (servers are
      the owner's; ask before a `yarn db:reset`) and record pass/fail with evidence in quickstart.md
- [ ] T066 Review with the openqodex skill before the push; then commit, push, open the PR
      `RED-94: <title>` (naming RED-95 in the body), run `yarn ci:local <head>`

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2**: Phase 2 blocks every story (decided rounds, choices, analytics types).
- **US1 (Phase 3)**: after Phase 2. The MVP.
- **US2 (Phase 4)**: after Phase 2; T043 needs T023 (the card's button).
- **US3 (Phase 5)**: after US2 (the round screen opens games; the round actions' guard).
- **US4 (Phase 6)**: after US2 and US3 (tests over their actions).
- **US5 (Phase 7)**: after Phase 2 and US2's `revealRoundTo`.
- **US6 (Phase 8)**: after US1.
- **Polish**: after the stories delivered.

### Within each story

Tests first and failing, then the league service, then the action, then the screen.

## Parallel Opportunities

- Phase 2: T009 and T014–T015 alongside T002–T008.
- US1: T020, T022 and T025 (tests) together; T026 alongside T021.
- US2: T028, T039 and T041 together; the league tasks (T029–T034) before the site's.
- US3: T044 and T050 together.

### Parallel example: User Story 2

```text
Task: "T039 Test useRoundClock in website/game/hooks/useRoundClock/useRoundClock.test.ts"
Task: "T041 Test WatchRoundScreen in website/game/screens/watchRoundScreen/watchRoundScreen.test.tsx"
Task: "T029 Test roundState in league/services/watchGame/roundState.test.ts"
```

## Implementation Strategy

### MVP first

1. Phases 1–2.
2. Phase 3 (US1): the shortcut and the bracket. Stop, preview with the owner.

### Incremental delivery

1. US2, the round screen. Preview (the owner's Brasfoot reference).
2. US3, opening one game.
3. US4–US6, mostly tests over what exists.
4. Polish, review, one PR for the whole spec (RED-94 and RED-95).
