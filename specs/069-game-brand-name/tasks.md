# Tasks: The Game Shows Its Own Name, Never "Endzone"

**Input**: `specs/069-game-brand-name/` (spec, plan, research D1–D6, quickstart)

**Tests**: required; each change ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-69`; paths below are under
`packages/website/game/` unless they start with `specs/`. Never start dev servers without the
owner's ask.

## Phase 1: Setup

- [x] T001 Record RED-68's PR, merge, main run and finish in
      `specs/068-game-date-timezone/tasks.md` (T013, T014).

  **Done**: Commits 8bbcf8b (T013) and fabff78 (T014).

---

## Phase 2: Foundation

- [x] T002 `noOldGameName.test.ts`: the guard over every non-test `.ts`/`.tsx` under `game/` and
      `app/play/`, comments dropped, `/(?<![\w@-])endzone(?![\w-])/i` (research D4). Run it on
      today's code and record the offenders (expected `broadcastHeader.tsx:35`,
      `fieldVisualization.tsx:242`, `tutorialContent.ts:56`, and nothing internal).

  **Done**: On today's code the guard lists exactly three offenders: `game/components/liveGameUi/broadcastHeader/broadcastHeader.tsx:35`, `game/components/liveGameUi/fieldVisualization.tsx:242` and `game/lib/tutorial/tutorialContent.ts:56`. No comment, identifier, import or class name.

---

## Phase 3: User Story 1 - The live game shows the game's name (Priority: P1) 🎯 MVP

**Goal**: the live bar reads "REDZONE BOSS LIVE".

**Independent Test**: the bar, rendered on its own, reads "REDZONE BOSS LIVE".

- [x] T003 [US1] `components/liveGameUi/broadcastHeader/broadcastHeader.test.tsx`: "renders the
      broadcast branding" asserts "REDZONE BOSS LIVE". Run it on today's code and record the failure.

  **Done**: On today's code: "Unable to find an element with the text: REDZONE BOSS LIVE"; the test failed.

- [x] T004 [US1] `components/liveGameUi/broadcastHeader/broadcastHeader.tsx:35` renders "REDZONE BOSS
      LIVE"; the docblock (line 4) follows (research D1). T003 passes; the guard lists two offenders.

  **Done**: The bar reads "REDZONE BOSS LIVE" and its docblock follows; T003 passes.

**Checkpoint**: the issue's own case is fixed.

---

## Phase 4: User Story 2 - No other text in the game says "endzone" (Priority: P2)

**Goal**: the field writes "end zone" and the tutorial welcomes the coach to Redzone Boss; the guard
passes.

**Independent Test**: the field reads "(75 yards to end zone)" with the ball at the own 25; the guard
lists no offender.

- [x] T005 [US2] `components/liveGameUi/fieldVisualization.test.tsx`: assert "(75 yards to end zone)".
      Run it on today's code and record the failure.

  **Done**: On today's code: "Unable to find an element with the text: (75 yards to end zone)"; the test failed.

- [x] T006 [US2] `components/liveGameUi/fieldVisualization.tsx:242` renders "yards to end zone"
      (research D2). T005 passes.

  **Done**: The field reads "(75 yards to end zone)"; T005 passes.

- [x] T007 [US2] `lib/tutorial/tutorialContent.ts:56` reads "Welcome to Redzone Boss!" (research D3).
      The guard (T002) passes.

  **Done**: The tutorial's first step reads "Welcome to Redzone Boss!"; the guard passes, and the onboarding tests (tutorial overlay, tooltip, welcome modal) still pass.

**Checkpoint**: the guard passes; no text in the game says "endzone".

---

## Phase 5: Polish & Cross-Cutting

- [x] T008 Take back each text on its own (T004, T006, T007), record the failing test and what it
      read, and restore it.

  **Done**: Each file taken back to main on its own: `broadcastHeader.tsx` failed the guard (`broadcastHeader.tsx:35`) and "renders the broadcast branding", and, once its assertion was updated in T009, `liveGameBroadcast.test.tsx` "composes the broadcast header"; `fieldVisualization.tsx` failed the guard (`fieldVisualization.tsx:242`) and "labels the ball from the side of the team that has it"; `tutorialContent.ts` failed the guard (`tutorialContent.ts:56`). Each passed again once restored.

- [x] T009 Gates from the repository root: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-14) The first `yarn test` failed one website test: `liveGameBroadcast.test.tsx` "composes the broadcast header" still asserted "ENDZONE LIVE" (the live page renders the bar). It now asserts "REDZONE BOSS LIVE" (5a99c9f); with `broadcastHeader.tsx` taken back it fails, and it passes restored. Then `yarn test`: backend 1,591 passed (3 skipped), shared 937, website 1,144. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T010 Self-review: a scope map (file → FR), component sizes (`fieldVisualization.tsx` was over
      200 lines before; record before and after), no tool folder, minimal comments.

  **Done**: No tool folder. Code changes: `broadcastHeader.tsx` (the text and its docblock line), `fieldVisualization.tsx` (one word), `tutorialContent.ts` (one title); tests: `broadcastHeader.test.tsx`, `liveGameBroadcast.test.tsx`, `fieldVisualization.test.tsx` (one assertion each) and the new `noOldGameName.test.ts`, whose two comments say why and what the pattern skips. Sizes: `fieldVisualization.tsx` 256 → 256 (over 200 before, not refactored), `broadcastHeader.tsx` 70 → 70. Scope map: FR-001 `broadcastHeader.tsx` and its two tests; FR-002 `fieldVisualization.tsx` and its test; FR-003 `tutorialContent.ts`; FR-004 `noOldGameName.test.ts`; FR-005 all the tests above; FR-006 nothing internal renamed. Records: `specs/069-game-brand-name/` and RED-68's tasks.

- [x] T011 With the owner's ok, the check in the running game (quickstart): headless
      `playwright-cli`, the env login. The live bar reads "REDZONE BOSS LIVE" in both themes, the
      field reads "yards to end zone", and the live page has no "endzone".

  **Done**: Skipped with the owner's "pode pular" (2026-10-14). The tests cover the bar alone (`broadcastHeader.test.tsx`), the bar inside the live page (`liveGameBroadcast.test.tsx`) and the field's text (`fieldVisualization.test.tsx`); the guard covers every text in `game/` and `app/play/`.

- [x] T012 Push through the pre-push hook and open the PR "RED-69: Jogo ao vivo ainda se chama
      "ENDZONE LIVE"". Watch CI until green, then main's run after the merge.

  **Done**: (2026-10-14/15) The pre-push hook ran the whole suite (backend 1,591 passed, 3 skipped; shared 937; website 1,144) and the architecture lint. PR #33's CI run 38667034697 was green (backend tests 9m15s; Publish site skipped, as on every PR). The owner merged it as 87e0e27 at 01:55 UTC on 2026-10-15. Main's run 38668240669 was green, Build Workspaces included, and Publish site published the site; the last 14 Vercel deployments read Ready. The owner reported a build error after the merge; no GitHub job, Supabase check or Vercel deployment had failed, and where it was seen is still open.

- [x] T013 After the owner merges, record it on the next branch (RED-70's) and run
      `/finish-issue RED-69`.

  **Done**: (2026-10-15) Recorded on RED-70's branch. `/finish-issue RED-69` with the owner's "pode continuar": no stack ran from `.worktrees/red-69` (the owner's ran from `.worktrees/red-70` and was left alone); the worktree and the local branch were removed and main fast-forwarded to 87e0e27. LINEAR_API_KEY is absent, so RED-69 stays in Done.

---

## Dependencies & Execution Order

- T001 first (records). T002 before the text changes: it lists what they must clear.
- US1 (T003 → T004) and US2 (T005 → T006, T007) touch different files and are independent once T002
  exists.
- T008–T010 need every change in; T011 needs the owner's ok; T012 after T009 and T010; T013 after
  the merge.

## Parallel Opportunities

- T003 and T005 are different files and can be written together.

## Implementation Strategy

- MVP: T002–T004, the live bar the issue names.
- Then US2, the field's term and the tutorial, which make the guard pass.
- Commit per story: the test and its change together, after the test was seen failing on today's
  code.
