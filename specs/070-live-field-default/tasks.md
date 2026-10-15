# Tasks: The Live Field Shows by Default, and the Game Remembers the Coach's Choice

**Input**: `specs/070-live-field-default/` (spec, plan, research D1–D5, quickstart)

**Tests**: required; each behavior ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-70`; paths below are under
`packages/website/game/` unless they start with `specs/`. Never start dev servers without the
owner's ask.

## Phase 1: Setup

- [x] T001 Record RED-69's PR, merge and main run in `specs/069-game-brand-name/tasks.md` (T012).

  **Done**: Commit 867530c.

---

## Phase 2: User Story 1 - The field shows by default (Priority: P1) 🎯 MVP

**Goal**: a coach who never hid the field sees it once the kickoff is over.

**Independent Test**: the live page, with nothing stored, shows "Ball at" and the button reads "Hide
field".

- [x] T002 [US1] `components/liveGameUi/liveGameBroadcast.test.tsx`, block "the live field": "shows
      once the kickoff is over, for a coach who never hid it". Run it on today's code and record the
      failure.

  **Done**: On today's code: "expected false to be true"; the field was hidden. The test failed.

- [x] T003 [US1] `hooks/useLiveGameBroadcast/liveFieldPreference.ts`: `readShowLiveField()` (shown
      unless the key holds "hidden"; a storage error reads as shown) and `saveShowLiveField(show)`
      (research D2). `useBroadcastUiState.ts` starts `showField` from `readShowLiveField`. T002
      passes.

  **Done**: The test passes: "Ball at" shows and the button reads "Hide field".

**Checkpoint**: the issue's first done-when.

---

## Phase 3: User Story 2 - The game remembers the coach's choice (Priority: P2)

**Goal**: hiding or showing the field carries to the next live game; storage errors never break the
page.

**Independent Test**: hide, mount again: hidden. Show, mount again: shown. With storage throwing: the
field shows and toggles, and no error escapes.

- [x] T004 [P] [US2] `liveGameBroadcast.test.tsx`: "stays hidden in the next game once the coach
      hides it", "shows in the next game once the coach shows it again", "shows, and still toggles,
      when the browser cannot keep the choice" (no error escapes the click). Record today's
      failures.

  **Done**: On today's code all three failed: "Unable to find an element with the title: Hide field" (twice) and "expected false to be true" (the field hidden).

- [x] T005 [P] [US2] `hooks/useLiveGameBroadcast/liveFieldPreference.test.ts`: a value it didn't
      write reads as shown; it reads back what it saved.

  **Done**: Two tests; they pass on the new module.

- [x] T006 [US2] `useBroadcastUiState.ts`: `setShowField(show)` sets the state and calls
      `saveShowLiveField(show)`, which stores "hidden" or removes the key and drops a storage error
      (research D2, D3). T004 and T005 pass.

  **Done**: The four page tests and the two module tests pass.

**Checkpoint**: both done-whens; the live page and preference tests pass.

---

## Phase 4: Polish & Cross-Cutting

- [x] T007 Run the live page's and the hook's whole test folders (`components/liveGameUi`,
      `hooks/useLiveGameBroadcast`): nothing else relied on the field starting hidden.

  **Done**: `components/liveGameUi` and `hooks/useLiveGameBroadcast`: 21 files, 151 tests pass.

- [x] T008 Take back each part on its own (the default, the read, the save, the read's and the save's
      error handling, the "hidden" match), record the failing test, and restore it.

  **Done**: Each part taken back on its own: starting hidden again (`useState(false)`) failed all four page tests; never reading the choice (`useState(true)`) and never saving it each failed "stays hidden in the next game"; the read without its error handling failed "cannot keep the choice" (the render threw); the save without it failed the same test once it checked for escaped errors ("expected [ Error: storage blocked ] to deeply equal []"; before that check the error escaped the click unseen); treating any stored value as hidden failed "reads a value it did not write as shown". Each passed again once restored.

- [x] T009 Gates from the repository root: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-15) `yarn test`: backend 1,591 passed (3 skipped), shared 937, website 1,150. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T010 Self-review: a scope map (file → FR), sizes, no tool folder, minimal comments.

  **Done**: No tool folder. Code: the new `liveFieldPreference.ts` (20 lines, two comments saying why a storage error is caught) and `useBroadcastUiState.ts` (95 → 102 lines: the initial state and `setShowField`); tests: `liveFieldPreference.test.ts` and the "the live field" block in `liveGameBroadcast.test.tsx`, with one comment on why. The tests and the change went in one commit (5ea405d) rather than one per story. Scope map: FR-001 the initial state and `readShowLiveField`, with "shows once the kickoff is over"; FR-002 the unchanged toggle, with "stays hidden" and "shows … again"; FR-003 `setShowField` and `saveShowLiveField`, with the same tests and the module test; FR-004 the two error paths, with "cannot keep the choice"; FR-005 all of them (T008). Records: `specs/070-live-field-default/` and RED-69's tasks.

- [x] T011 With the owner's ok, the check in the running game (quickstart).

  **Done**: (2026-10-15) On the owner's stack, run from this worktree, headless playwright-cli in a fresh in-memory profile, signed in with the local account, ATL x GB of week 5. With nothing stored, the bar's button read "Hide field" during the coin toss and kickoff, and after Start Game the field showed ("Ball at", "(73 yards to end zone)", the replay "ATL +22 YARDS"). Hide field stored "hidden"; reopening the game page (the dashboard, then the game again, which restarts it on the local database) kept the field hidden through the ceremony and after Start Game, with the button reading "Show field". Show field removed the key; reopening showed the field again. The game was left paused in Q1.

- [x] T012 Push through the pre-push hook and open the PR "RED-70: Campo do jogo ao vivo começa
      escondido". Watch CI until green, then main's run after the merge.

  **Done**: (2026-10-15) The pre-push hook ran the whole suite (backend 1,591 passed, 3 skipped; shared 937; website 1,150) and the architecture lint. PR #34's CI run 38734698196 was green (backend tests 8m39s; Publish site skipped, as on every PR). The owner merged it as 2b8f19f at 14:32 UTC. Main's run 38752298664 was green and Publish site published the site (the local `gh run watch` lost its connection to api.github.com and exited 1; the run itself succeeded).

- [x] T013 After the owner merges, record it on the next branch and run `/finish-issue RED-70`.

  **Done**: (2026-10-15) Recorded on RED-72's branch. `/finish-issue RED-70` with the owner's "ok, pode continuar": the owner's stack had already stopped (3000 and 3001 free); the worktree and the local branch were removed and main fast-forwarded to 2b8f19f. LINEAR_API_KEY is absent, so RED-70 stays in Done.

---

## Dependencies & Execution Order

- T001 first (records). US1 (T002 → T003), then US2 (T004, T005 → T006): T006 extends the hook T003
  changed.
- T007–T010 need every change in; T011 needs the owner's ok; T012 after T009 and T010; T013 after
  the merge.

## Parallel Opportunities

- T004 and T005 are different files and can be written together.

## Implementation Strategy

- MVP: T002–T003, the field shown by default.
- Then US2, the remembered choice.
- Commit per story: the tests and the change together, after the tests were seen failing on today's
  code.
