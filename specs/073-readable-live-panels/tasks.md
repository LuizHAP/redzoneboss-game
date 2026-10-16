# Tasks: The Pause Statistics, the Week Ticker and the Linescore Read in Both Themes

**Input**: `specs/073-readable-live-panels/` (spec, plan, research D1–D5, quickstart)

**Tests**: required; each fix ships with a component test written first and shown failing on today's
code.

Run everything from the worktree `.worktrees/red-73`; paths below are under
`packages/website/game/components/liveGameUi/` unless they start with `specs/`. Never start dev
servers without the owner's ask.

## Phase 1: Setup

- [x] T001 Record RED-72's merge, main run and finish in `specs/072-box-score-from-plays/tasks.md`
      (T013, T014), once its main run is green and the finish ran.

  **Done**: Recorded in this branch's next commit, with RED-72's T013 and T014.

---

## Phase 2: User Story 1 - The pause statistics read in the light theme (Priority: P1) 🎯 MVP

- [x] T002 [US1] `playerStatsPanel.test.tsx`: the Team tab and the Passing tab have no fixed white;
      their values and the "Passing Leaders" title use `text-foreground` (research D4). Record
      today's failure.

  **Done**: On today's code both failed: the Team row's value and the category title had `text-white`.

- [x] T003 [US1] `playerStatsPanel.tsx`: the five `text-white` become `text-foreground` (research
      D1). T002 passes.

  **Done**: Both tests pass.

---

## Phase 3: User Story 2 - The week ticker reads in both themes (Priority: P2)

- [x] T004 [P] [US2] `weekScoreboard/weekScoreboard.test.tsx`: white text on the bars, the winner's
      and the coach's own bars, the dark middle cell (research D4). Record today's failure.

  **Done**: On today's code all four failed: no `text-white` on the bars, `from-green-700 to-green-600` on the winner's, `from-primary/30` on the coach's own game, `bg-black/40` behind LIVE and FINAL.

- [x] T005 [US2] `weekScoreboard/weekScoreboard.tsx`: the classes of research D2. T004 passes.

  **Done**: The four tests pass.

---

## Phase 4: User Story 3 - Both linescore totals read in both themes (Priority: P3)

- [x] T006 [P] [US3] `scoreDisplay.test.tsx`: both totals in one color, the home one not
      `text-accent`. Record today's failure.

  **Done**: On today's code the home total had `text-accent`; the test failed.

- [x] T007 [US3] `scoreDisplay.tsx`: the home total moves off `text-accent` (research D3). T006
      passes.

  **Done**: The test passes.

---

## Phase 5: Polish & Cross-Cutting

- [x] T008 Run the live game UI's whole test folder: nothing else relied on the old classes.

  **Done**: `components/liveGameUi`: 16 files, 133 tests pass.

- [x] T009 Gates from the repository root: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-15) `yarn test`: backend 1,603 passed (3 skipped), shared 937, website 1,157 (7 new). `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0. The first commit was refused by ESLint (`strict-boolean-expressions` on a `find` predicate in `scoreDisplay.test.tsx`); the predicate compares with `=== true`.

- [x] T010 Self-review: a scope map (file → FR), sizes, no tool folder, minimal comments.

  **Done**: No tool folder. Code: class changes only, in `playerStatsPanel.tsx` (5), `weekScoreboard.tsx` (7) and `scoreDisplay.tsx` (1); no comment added in them. Tests: one block per file, each with a short why; `weekScoreboard.test.tsx` moves its sample games to the file's top. Sizes unchanged: 420, 216 and 256 lines, already over 200 before, not refactored. Scope map: FR-001 `playerStatsPanel.tsx` and its test; FR-002 `weekScoreboard.tsx` and its test; FR-003 `scoreDisplay.tsx` and its test; FR-004 all three tests, seen failing on today's code. Records: `specs/073-readable-live-panels/` and RED-72's tasks.

- [x] T011 With the owner's ok, the check in the running game (quickstart), measuring the ticker's
      contrast in both themes.

  **Done**: (2026-10-15) On the owner's stack, run from this worktree, headless playwright-cli signed in with the local account; contrast measured from the computed colors (WCAG). With the owner's "pode continuar" the local season moved to week 6 ("Advance to week 6" on the Central), since week 5's game was over and a finished game shows no linescore. Week 6's NO x GB in progress, both themes: the ticker's names and scores read 7.58:1 at the least (before, 1.9 to 2.6:1 in the light theme), LIVE 4.74:1, the quarter 12.02:1; both linescore totals red (rgb 220, 40, 40), 3.7 to 4.1:1 on the panel's near black, as the visitor's total already was. Paused in the light theme, Statistics: no fixed white, the Team rows 17.93:1, the Passing tab's "Passing Leaders" and its values rgb(23, 23, 23) on the white card. The game was left paused at a 4th down decision in Q1.

- [x] T011b After the check, both totals `text-white` (the owner's "faça o recomendado" on the red
      totals at 3.7 to 4.1:1; research D3); the test asserts white on both.

  **Done**: With the red totals of 3f07c37 the test failed; with white it passes.

- [x] T012 Push through the pre-push hook and open the PR "RED-73: Estatísticas da pausa, ticker da
      semana e total do placar ilegíveis em um dos temas". Watch CI until green, then main's run
      after the merge.

  **Done**: (2026-10-15) The first push's hook timed out `matchEngine.test.ts`'s seeds check (41 s, limit 30 s, load average near 30 with the local stack running); alone it passed in 1.7 s and the second push ran the whole suite green (backend 1,603 passed, 3 skipped; shared 937; website 1,157). PR #36 opened; the owner merged it as 40d8dee at 20:55 UTC while its CI run 38805745248 was still running; that run then finished green (Publish site skipped). Main's run 38805863842 was green and Publish site published the site.

- [x] T013 After the owner merges, record it on the next branch and run `/finish-issue RED-73`.

  **Done**: (2026-10-15) Recorded on RED-74's branch. `/finish-issue RED-73` with the owner's "ok, então pode começar": the owner's stack had already stopped; the worktree and the local branch were removed and main fast-forwarded to 40d8dee. LINEAR_API_KEY is absent, so RED-73 stays in Done. The local season was left in week 6, GB x NO paused at a 4th down decision in Q1.

---

## Dependencies & Execution Order

- The three stories touch different files and are independent; each test before its fix.
- T008–T010 need every fix in; T011 needs the owner's ok; T012 after T009 and T010; T013 after the
  merge. T001 waits for RED-72's main run and finish.

## Implementation Strategy

- MVP: T002–T003, the pause statistics.
- Then the ticker and the linescore.
- One commit for the tests and the fixes, after every test was seen failing on today's code.
