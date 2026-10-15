# Tasks: A Finished Game's Box Score Counts First Downs, Third Downs, Time of Possession and Possessions

**Input**: `specs/072-box-score-from-plays/` (spec, plan, research D1–D7, quickstart)

**Tests**: required; the whole-game check is written first and shown failing on today's zeros, and
each rule has a test that fails without it.

Run everything from the worktree `.worktrees/red-72`; paths below are under
`packages/backend/src/services/` unless they start with `specs/`. Never start dev servers without the
owner's ask.

## Phase 1: Setup

- [x] T001 Record RED-70's PR, merge, main run and finish in `specs/070-live-field-default/tasks.md`
      (T012, T013).

  **Done**: commit 68e5b7e.

---

## Phase 2: User Story 1 - A finished game's box score has the real numbers (Priority: P1) 🎯 MVP

**Goal**: games closed by `finalizeGame` store first downs, third downs, time of possession and
possessions.

**Independent Test**: 16 whole games: the stored numbers equal the worker's count (time of possession
within the clock that ran).

- [x] T002 [US1] `gameFinalization/boxScoreMatchesGame.integration.test.ts`: play week 1's games with
      `finishLiveGame` and compare each stored box score with the worker's in-memory count (research
      D6). Run it on today's code and record the failure.

  **Done**: On today's code the first game read 0 everywhere and "00:00" while the worker had counted 23 and 17 first downs, 11 and 11 possessions, 13 and 10 third-down attempts (7 and 5 converted), 31:30 and 27:07; the test failed.

- [x] T003 [US1] `stats/driveStatsFromPlays.ts`: the worker's rules replayed over the saved rows
      (research D2); `stats/teamGameStatsCalculator.ts` merges the four numbers into the totals. T002's
      first downs, third downs and possessions pass.

  **Done**: First downs, third downs and possessions matched the worker on all 16 games. Time of possession was below the worker's (first game: 30:44 and 26:26 against 31:30 and 27:07): see T004.

- [x] T004 [US1] Compare the derived clock with the worker's snap by snap and settle time of
      possession (research D3, D4, D5).

  **Done**: Over four games, the clock matched the worker on every snap but those where the clock stops first (end of a quarter, two-minute warning), where the worker adds the whole runoff: the box score keeps the clock that ran. One game ended in overtime on a touchdown at 5:25 and the "to 0:00" rule counted 325 s for it: the last overtime row adds nothing. Without sorting by `sequence` the rows came out of order. T002's time of possession check is now "above 0, at most the worker's, both within the game's length".

- [x] T005 [P] [US1] `stats/driveStatsFromPlays.test.ts`: one test per rule (research D6).

  **Done**: 9 tests pass.

**Checkpoint**: the issue's first done-when.

---

## Phase 3: User Story 2 - The end-of-game screens show them (Priority: P2)

**Goal**: the "Game Final" of a reopened game and the "Sim to End" summary read the stored first
downs and possessions.

**Independent Test**: `loadGameBoxScore`, which the game's details send to both screens, returns the
worker's first downs and possessions.

- [x] T006 [US2] `boxScoreMatchesGame.integration.test.ts`: "reaches the end-of-game screens through
      the game's details" over the 16 games. The front end already maps `firstDowns` and
      `possessions` from the box score (`finishedGame.ts`, covered by `finishedGame.test.ts`).

  **Done**: It passes; on today's code it read 0.

**Checkpoint**: both done-whens; 16 games, 3 checks.

---

## Phase 4: Polish & Cross-Cutting

- [x] T007 Run the stats, finalization and live game test folders (`services/stats`,
      `services/gameFinalization`, `services/backgroundGameSimulation`): nothing relied on the zeros.

  **Done**: 54 files, 251 tests passed (3 skipped) before the new ones; with them, the stats and finalization folders pass 42 tests.

- [x] T008 Make the whole-game tests independent of each other: play the 16 games in `beforeAll`.

  **Done**: Taking a rule back stopped the first test at its first game, so the next two failed on unfinished games; the games are played once, before the tests.

- [x] T009 Take back each rule on its own, record the failing tests, restore it.

  **Done**: today's zeros failed the three whole-game tests; a fumble counted, penalties counted, no possession on a kickoff, on a missed field goal, on a turnover on downs, and one on a takeaway returned for a score each failed their rule test and the whole-game tests; no possession on a punt failed the punt test once its punt returned for a score was a scoring row (before, the 4th-down rule covered every punt and no test failed); the last overtime snap run to 0:00 failed its test and the time of possession check; a quarter's last snap counting nothing failed the two-minute and quarter-end test; reading the rows unsorted failed the order test (once its two snaps were the two teams') and the time of possession check. Each passed again once restored.

- [x] T010 Gates from the repository root: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-15) `yarn test`: backend 1,603 passed (3 skipped; 12 new), shared 937, website 1,150. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T011 Self-review: a scope map (file → FR), sizes, no tool folder, minimal comments.

  **Done**: No tool folder. Code: the new `stats/driveStatsFromPlays.ts` (82 lines; a docblock with the rules' source and one comment on the overtime snap) and `stats/teamGameStatsCalculator.ts` (108 → 122 lines: the merge, and the docblock's sentence about the zeros removed); tests: `driveStatsFromPlays.test.ts` and `boxScoreMatchesGame.integration.test.ts`, each with a short why. Scope map: FR-001 and FR-002 `driveStatsFromPlays.ts` and the calculator, with both test files; FR-003 the plays as the only source (no in-memory state read); FR-004 "reaches the end-of-game screens through the game's details"; FR-005 the whole-game check failing on the zeros (T002) and T009; FR-006 the instant engine's writer and stored rows untouched. Records: `specs/072-box-score-from-plays/` and RED-70's tasks.

- [x] T012 With the owner's ok, the check in the running game (quickstart).

  **Done**: (2026-10-15) On the owner's stack, run from this worktree, headless playwright-cli signed in with the local account. ATL x GB of week 5 (in progress, so opening it restarted it): coin toss, kickoff, Start Game, then "Sim to End" (its browser confirmation accepted). The game went to overtime, ATL 37 x 34 GB. The summary read "First Downs 23 - 20" and "Possessions: 15" for each team; the stored rows hold ATL 23 first downs, 6/14 on third down, 31:56, 15 possessions, and GB 20, 7/17, 32:03, 15 (203 plays). Reopened from the Central, the finished game's "Game Final" read the same numbers; the game stayed completed 37-34 with its two box score rows, and the season stayed in week 4 ("Continue to Next Week" not pressed).

- [x] T013 Push through the pre-push hook and open the PR "RED-72: Box score de jogo terminado guarda
      0 em first downs, posses, 3ª descida e tempo de posse". Watch CI until green, then main's run
      after the merge.

  **Done**: (2026-10-15) The pre-push hook ran the whole suite (backend 1,603 passed, 3 skipped; shared 937; website 1,150) and the architecture lint. PR #35's CI run 38791018357 was green (Publish site skipped, as on every PR). The owner merged it as 46c2243. Main's run 38798727438 was green and Publish site published the site.

- [x] T014 After the owner merges, record it on the next branch and run `/finish-issue RED-72`.

  **Done**: (2026-10-15) Recorded on RED-73's branch. `/finish-issue RED-72` with the owner's "Sim, pode começar": the owner's stack, run from `.worktrees/red-72`, was stopped (SIGTERM to its process group; 3000 and 3001 free in 2 s); the worktree and the local branch were removed and main fast-forwarded to 46c2243. LINEAR_API_KEY is absent, so RED-72 stays in Done.

---

## Dependencies & Execution Order

- T002 before T003 (seen failing first); T004 after T003; T005 with T003–T004; T006 after T003.
- T007–T011 need every change in; T012 needs the owner's ok; T013 after T010 and T011; T014 after
  the merge.

## Implementation Strategy

- MVP: T002–T005, the stored numbers.
- Then US2's check through the game's details.
- One commit for the tests and the change, after the whole-game test was seen failing on today's
  code.
