# Tasks: A Game's Date Reads the Same Day in Every Time Zone

**Input**: `specs/068-game-date-timezone/` (spec, plan, research D1–D6, quickstart)

**Tests**: required; each fix ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-68`; paths below are under
`packages/website/game/` unless they start with `specs/`. Never start dev servers without the
owner's ask.

Every test forces the browser's time zone with `vi.stubEnv('TZ', 'America/Sao_Paulo')` and restores
it with `vi.unstubAllEnvs()` in `afterEach` (research D5). The game stored as
`2026-09-14T00:00:00.000Z` must read "Mon Sep 14".

## Phase 1: Setup

- [x] T001 Record RED-67's PR, merge, main run and finish in
      `specs/067-readable-team-colors/tasks.md` (T017, T018).

  **Done**: commits c6ad317 and 8b2221e.

---

## Phase 2: Foundation

- [x] T002 `lib/career/gameDateLabel.test.ts`: `2026-09-14T00:00:00.000Z` reads "Mon Sep 14" with the
      time zone at `America/Sao_Paulo`, `Asia/Tokyo` and UTC, and a date-only `2026-09-14` reads the
      same (research D1). `gameDateLabel.ts` stays as it is; the test passes on it.

  **Done**: 4 tests pass on the untouched helper: the three zones and the date-only value.

---

## Phase 3: User Story 1 - The schedule shows the Central's day, with no time (Priority: P1) 🎯 MVP

**Goal**: the schedule's game card reads the stored day in the Central's format, with no time.

**Independent Test**: in `America/Sao_Paulo`, a card for a game stored as
`2026-09-14T00:00:00.000Z` reads "Mon Sep 14" and shows no "AM", "PM" or "@".

- [x] T003 [US1] `components/schedule/gameCard.test.tsx`: a scheduled game and a completed game,
      rendered in `America/Sao_Paulo`. Both read "Mon Sep 14"; the scheduled one shows no time. Run
      it on today's code and record what it printed (expected "Sun, Sep 13" and "@ 9:00 PM").

  **Done**: On today's code, in `America/Sao_Paulo`, the scheduled card read "Sun, Sep 13@ 9:00 PM" and the completed one "Sun, Sep 13"; both tests failed.

- [x] T004 [US1] `components/schedule/gameCard.tsx`: drop `gameDate`, `formattedDate` and
      `formattedTime`; the header renders `gameDateLabel(game.scheduledDate)`; remove the
      `@ {formattedTime}` span (research D2). T003 passes.

  **Done**: Both card tests pass: "Mon Sep 14", no time.

**Checkpoint**: the schedule and the Central agree; T002 and T003 pass.

---

## Phase 4: User Story 2 - The standings' game lists show the same day (Priority: P2)

**Goal**: the Games tab and the Compare tab's head-to-head list read the stored day in the same
format.

**Independent Test**: in `America/Sao_Paulo`, a game stored as `2026-09-14T00:00:00.000Z` reads "Mon
Sep 14" in both lists.

- [x] T005 [P] [US2] `components/standings/gameRecords.test.tsx`: a completed game in
      `America/Sao_Paulo` reads "Mon Sep 14". Record what today's code printed (expected "Sun, Sep
      13").

  **Done**: On today's code, in `America/Sao_Paulo`, the row read "Sun, Sep 13"; the test failed.

- [x] T006 [P] [US2] `components/standings/teamComparison.test.tsx`: two teams with one
      head-to-head game in `America/Sao_Paulo`; the game reads "Mon Sep 14". Record what today's
      code printed (expected "9/13/2026").

  **Done**: On today's code, in `America/Sao_Paulo`, the head-to-head game read "9/13/2026"; the test failed.

- [x] T007 [US2] `components/standings/gameRecords.tsx`: remove the local `formatDate`; the row
      renders `gameDateLabel(game.scheduledDate)` (research D3). T005 passes.

  **Done**: The test passes: "Mon Sep 14". The file lost 8 lines (345 → 337).

- [x] T008 [US2] `components/standings/teamComparison.tsx:370`: render
      `gameDateLabel(game.scheduledDate)` (research D4). T006 passes.

  **Done**: The test passes: "Mon Sep 14".

**Checkpoint**: all four places read the same day; T002–T008 pass.

---

## Phase 5: Polish & Cross-Cutting

- [x] T009 Take back each fix on its own (T004, T007, T008), record the failing test and what it
      read, and restore the fix. Run the four test files once more with `TZ=UTC` in front, as on CI.

  **Done**: Each file taken back to main on its own: `gameCard.tsx` failed both card tests, `gameRecords.tsx` and `teamComparison.tsx` failed theirs; each passed again once restored. With only the `@ 9:00 PM` span put back, the scheduled card's test failed and the completed one passed. The four files with `TZ=UTC` in front, as on CI: 8 tests pass.

- [x] T010 Gates from the repository root: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-14) `yarn test`: backend 1,591 passed (3 skipped), shared 937, website 1,143. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T011 Self-review: a scope map (file → FR), component sizes (the three components were over
      200 lines before; record before and after), no tool folder, minimal comments.

  **Done**: No tool folder. Code changes: `gameCard.tsx`, `gameRecords.tsx` and `teamComparison.tsx` swap their own date code for `gameDateLabel`; no comment added in them (the tests carry a short why). Sizes, before → after: `gameCard.tsx` 243 → 231, `gameRecords.tsx` 345 → 337, `teamComparison.tsx` 421 → 422 (the import). Scope map: FR-001, FR-002 and FR-005 `gameDateLabel.test.ts`; FR-001 to FR-005 `gameCard.tsx` and its test; FR-001, FR-002, FR-004 and FR-005 `gameRecords.tsx`, `teamComparison.tsx` and their tests. Records: `specs/068-game-date-timezone/` and RED-67's tasks.

- [x] T012 With the owner's ok, the check in the running game (quickstart): headless
      `playwright-cli`, the env login, BRT. The Central, the schedule, the Games tab and the Compare
      tab read the same day, and the schedule shows no time.

  **Done**: (2026-10-14) On the owner's stack, run from this worktree, headless playwright-cli signed in with the local account; the browser's zone was America/Sao_Paulo, where midnight UTC of Oct 5 reads Sun Oct 4, 9 PM. The Central's week 5 card and its Upcoming list read "Mon Oct 5"; the schedule's week 5 cards read "Mon Oct 5" and week 2's GB x IND, the issue's game, "Mon Sep 14", with no AM/PM time anywhere on the page (the "Q2 - 8:16" badge is the clock of the games in progress). The standings' Games tab, filtered to week 2, reads "Week 2 • Mon Sep 14" on every row, and the Compare tab for GB and IND lists their game as "Mon Sep 14". No numeric date shows on either tab.

- [x] T013 Push through the pre-push hook and open the PR "RED-68: Calendário mostra o jogo um dia
      antes e com horário inventado (fuso)". Watch CI until green, then main's run after the merge.

  **Done**: (2026-10-14) The pre-push hook ran the whole suite (backend 1,591 passed, 3 skipped; shared 937; website 1,143) and the architecture lint, and the push went through. PR #32 opened; its CI run 38637875267 was green: Lint & Format, Migrations, the backend (9m3s), shared and website tests, and Build Workspaces passed; Publish site skipped, as on every PR. The owner merged it as 15a252d at 22:15 UTC; RED-68 moved to Done in Linear through the GitHub integration.

- [x] T014 After the owner merges, record it on the next branch (RED-69's) and run
      `/finish-issue RED-68`.

  **Done**: (2026-10-14) Recorded on RED-69's branch. Main's run 38646309608 for 15a252d was green: every job passed and Publish site published the site. `/finish-issue RED-68` with the owner's "pode continuar": the owner's stack, run from `.worktrees/red-68`, was stopped (SIGTERM to its process group; 3000 and 3001 free in 2 s); the worktree and the local branch were removed and main fast-forwarded to 15a252d. LINEAR_API_KEY is absent, so RED-68 stays in Done.

---

## Dependencies & Execution Order

- T001 is done. T002 comes first: it pins the formatter the three places will use.
- US1 (T003 → T004) and US2 (T005, T006 → T007, T008) are independent of each other once T002
  passes.
- T009–T011 need every fix in; T012 needs the owner's ok; T013 after T010 and T011; T014 after the
  merge.

## Parallel Opportunities

- T005 and T006 are different files and can be written together.
- US1 and US2 touch different files and could run side by side after T002.

## Implementation Strategy

- MVP: T002–T004, the schedule card the issue names.
- Then US2, the same fix in the standings.
- Commit per story: the test and its fix together, after the test was seen failing on today's code.
