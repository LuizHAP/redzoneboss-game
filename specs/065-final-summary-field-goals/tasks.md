# Tasks: The Final Summary Counts Every Field Goal of the Game

**Input**: `specs/065-final-summary-field-goals/` (spec, plan, research D0–D2, quickstart)

**Tests**: required; the fix ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-65`. Never start dev servers.

## Phase 1: Setup

- [x] T001 Record RED-71's merge on this branch in `specs/071-finished-game-reset/tasks.md`
      (T021: PR #28, the push retried after an unrelated supertest flake, its CI; T022: merged as
      `476fef3`, the `main` run, the finish).

  **Done**: RED-71's T021 and T022 recorded.

---

## Phase 2: User Story 1 - The summary after "Sim to End" counts the whole game (Priority: P1) 🎯 MVP

**Goal**: after "Sim to End", the summary shows the stored box score. **Independent Test**: an away
miss in the browser, then two home makes on the server, reads 0/1 and 2/2.

- [x] T002 [US1] In `packages/website/game/lib/gamePlay/useGameEngine.test.ts`, extend the "Sim to
      End" case.
  - The away team, which received the kickoff, misses a field goal in the browser: one served
    play, `field_goal`, `missed`.
  - `/finish` ends the game.
  - `/games/:id/details` carries a box score with the away team at 0/1 and the home team at 2/2,
    with yards and punts.
  - Assert that the summary's stats match the box score. Record that it fails on the untouched code
    (home 0/0).

  **Done**: fails on the untouched code: after "Sim to End", the home team read 0/0 field goals and the browser's yards.

- [x] T003 [US1] Split `loadBoxScore(gameId)` out of `loadFinishedGame.ts`, export
      `teamStatsFromBoxScore` from `finishedGame.ts`, and make `simulateInstantly` take the box
      score's stats when it has them. T002 passes, and the RED-71 tests still pass.

  **Done**: T002 passes; `game/lib/gamePlay`: 77 passed (RED-71's tests included). `useGameEngine.ts` gains the read and one spread.

- [x] T004 [US1] Add a case where the details request fails after "Sim to End": the summary keeps
      the browser's stats (FR-004).

  **Done**: "keeps the browser's numbers when the box score can't be read": the game ends and the summary keeps the browser's 0/1. The two "Sim to End" cases share one setup in `useGameEngine.test.ts`.

---

## Phase 3: User Story 2 - A game played to the end counts its field goals right (Priority: P2)

**Goal**: the issue's case pinned where each count is made. **Independent Test**: one miss and two
makes in the same game give 0/1 and 2/2.

- [x] T005 [P] [US2] In `executePlayAsync.test.ts`, run three snaps through the harness: a home
      missed field goal, then two away made field goals, each with its own offense. Assert home 0/1
      and away 2/2. It passes on main since RED-63; record that it is a pin (research D2).

  **Done**: passes on main, as research D2 expects: three snaps, each from its own state, give 0/1 and 2/2. It pins the count; RED-63's tests are the ones that failed before its fix.

- [x] T006 [P] [US2] Create `packages/backend/src/services/stats/teamGameStatsCalculator.test.ts`.
      The same three plays give the stored box score 0/1 and 2/2. Record that it is a pin.

  **Done**: `teamGameStatsCalculator.test.ts` (new; the calculator had no test of its own) passes on main: 0/1 and 2/2. It pins the count the summary shows after "Sim to End".

---

## Phase 4: Polish

- [x] T007 Revert T003 and record that T002 fails, then restore.

  **Done**: with `...wholeGameStats` removed, T002's test fails (the home team without its two field goals); restored, it passes.

- [x] T008 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
      `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-14) `yarn test`: backend 1,581 passed (3 skipped), shared 937, website 1,112. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T009 Self-review `git diff origin/main -M` with a scope map (file → FR).

  **Done**: 13 files, no tool folder. The code change is 3 files: `useGameEngine.ts` (+11: the read and one spread), `loadFinishedGame.ts` (the box score reading split out, no copy) and `finishedGame.ts` (the mapping exported). Scope map: FR-001, FR-002 and FR-004 `useGameEngine.ts`, `loadFinishedGame.ts`, `finishedGame.ts`; FR-003 the two pins; FR-005 every test. Records: `specs/065-final-summary-field-goals/`, RED-71's tasks.

- [x] T010 With the owner's ok, the check in the running game (quickstart step 3).

  **Done**: (2026-10-14) Checked on the owner's stack on this branch, with headless playwright-cli and the local account. The owner allowed the advance to week 4. The first start of `yarn dev` failed on a Turbopack Google font build error (`@vercel/turbopack-next/internal/font/google/font`); after the owner cleared `packages/website/.next` and restarted, the page loaded. Steps: (1) "Advance to week 4" closed week 3 (16 completed) and opened week 4 (16 scheduled). (2) BUF x GB was played in the browser to Q3 9:12: 113 plays, one field goal made by each team (field goal and punt picked on GB's 4th downs). (3) "Sim to End" ended it GB 28 x 25 BUF with 175 plays. The summary read field goals 1/1 - 2/2, punts 8 - 7, yards 299 x 419 and turnovers 1 - 1, matching the game's plays and its stored box score. GB's second field goal was kicked on the server; the browser's count had GB at 1/1. (4) A reload showed the same summary, with "Back to Central". First downs and possessions read 0, as the box score keeps them (RED-72).

- [x] T011 Push and open the PR "RED-65: Resumo do fim de jogo conta field goals errados"; watch CI
      until green.

  **Done**: (2026-10-14) The push passed the pre-push hook on the first try (backend 1,581 with 3 skipped, shared 937, website 1,112, lint:arch). PR #29: Build Workspaces, Lint & Format, Migrations and the three test jobs passed; Supabase Preview skipped (no migration).

- [x] T012 After the owner merges, record it on the next branch and `/finish-issue RED-65`.

  **Done**: merged as `2221f91`. The `main` run's Migrations job failed on the GitHub runner: `supabase db start` couldn't bind 54422 ("address already in use"), so Publish site was skipped. The owner allowed a rerun, and attempt 2 passed every job, Publish site included. Recorded on the RED-66 branch. `/finish-issue RED-65` removed the worktree and the local branch (no dev server ran from it); the issue stays in Done in Linear.

## Dependencies

T001 comes first. US1 (T002–T004) and US2 (T005–T006) are independent of each other. T007–T012 come
last.
