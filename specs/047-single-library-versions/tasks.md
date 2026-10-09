---
description: 'Task list for RED-47, one version of each library'
---

# Tasks: One Version of Each Library

**Input**: Design documents from `specs/047-single-library-versions/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the shared schemas get parity tests, written and committed on zod 3 before the bump
(research R5). Elsewhere nothing changes behavior; the proof is the existing suites with unchanged
assertions, the gates, the browser walkthrough and a local signup (quickstart).

**Organization**: tasks are grouped by user story. Every story runs `yarn install` and changes
`yarn.lock`, so the stories run one after another, in the order below.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

- [x] T001 Check the worktree before any change: `.env` and `.env.development.local` present at
      the root; `.husky/_` exists (run `yarn husky` if not, or every hook is skipped without a
      word); `yarn install --immutable` passes. Record the test totals of the current tree as the
      baseline: shared 39, frontend 885, website 7, backend (run `yarn test` and note it).

  Done: both env files and `.husky/_` present; `yarn install --immutable` exits 0. Baseline at `a1cfb68`: shared 39, frontend 885, website 7, backend 1,446 passed and 3 skipped with 1 failure, "keeps QB sneaks for short yardage". Alone, that file then failed 3 of 8 runs on the unchanged tree, the known flake (research R8).

- [x] T002 Take the reference screenshots from the stack the user runs on `main` (React 18), with
      `playwright-cli -s=red47` at `http://localhost:5173`, the user signing in once: HQ, roster
      (with its filters), schedule, standings, the records screen, a live game with its
      play-by-play filter, the Button `gradient` variant on login, signup and home, and a team
      card on hover (quickstart step 5, research R6). Keep them in the scratchpad.

  Done: the user ran `yarn dev` from the main checkout (React 18). Headless `playwright-cli -s=red47`, 1280×1400, signed in with the local account from `.env.development.local`. Screens: home, login and signup (logged out), HQ, roster, schedule, standings, the games tab of standings (records), the team picker (`/franchise?change=true`, nothing confirmed) and a hovered team card, each with a screenshot after the page settled, a dump of every element's classes and the page text. A second pass of the signed-in screens was pixel-identical to the first. Live game: week 1, GB at TB, coin toss, kickoff, plays through Q2, the play-by-play with its Filter (`lucide-filter`); left paused, not finished. Console: 0 errors, 1 warning (the `@tanstack/router-devtools` rename notice).

---

## Phase 2: User Story 1 - The game keeps working on the newer libraries (Priority: P1) 🎯 MVP

**Goal**: the game on React 19, tailwind-merge 3.4.0, lucide-react 0.511.0, supabase-js 2.90.1 and
the Radix slot 1.2.4, with no change a player can see apart from the Filter icon.

**Independent Test**: the frontend's tests pass with unchanged assertions, its type check and
build pass, and the walkthrough of T025 matches T002's references.

- [x] T003 [US1] `packages/frontend/package.json`: `react` and `react-dom` 19.2.3, `@types/react`
      19.2.8, `@types/react-dom` 19.2.3, `tailwind-merge` 3.4.0, `lucide-react` 0.511.0,
      `@supabase/supabase-js` 2.90.1, `@radix-ui/react-slot` 1.2.4, exact versions (research R1).
      `yarn install` updates `yarn.lock`.

  Done: `yarn install` exits 0 with the same peer warnings as before; the frontend resolves React 19.2.3, `@types/react` 19.2.8, `@types/react-dom` 19.2.3, tailwind-merge 3.4.0, lucide-react 0.511.0, supabase-js 2.90.1 and the slot 1.2.4. `yarn.lock` loses the React 18 entries (10 lines in, 93 out).

- [x] T004 [P] [US1] Add `import type { JSX } from 'react';` (in `import/order` position) to the
      11 route tests that use the global `JSX` namespace, which `@types/react` 19 removed:
      `packages/frontend/src/routes/{dashboard,dashboardStates,franchise,game.$gameId,index,login,profile,roster,schedule,signup,standings}.test.tsx`.
      Nothing else in those files changes (research R3).

  Done: one `import type { JSX } from 'react';` line per file, after the last external import before `vitest`.

- [x] T005 [P] [US1] `packages/frontend/src/components/ui/input/input.test.tsx:215`: declare the
      ref as `React.RefObject<HTMLInputElement | null>`. This clears the type errors at lines
      215–224 and the `strict-boolean-expressions` error at line 222, with no assertion change
      (research R3).

  Done: one annotation changed; no other line.

- [x] T006 [US1] Frontend gates: `npx tsc --noEmit -p .` in `packages/frontend`,
      `yarn workspace @endzone/frontend run build` (`tsc -b` and `vite build`),
      `yarn workspace @endzone/frontend run test` (885 passed), and `yarn lint`. Then
      `git diff -- 'packages/frontend/**/*.test.tsx'` shows imports and type annotations only.
      Commit.

  Done: `npx tsc --noEmit -p .` 0, `build` 0 (the usual chunk-size notice), tests 885/885 with the same console warnings as on React 18 (the `<div>` inside `<p>` warning now in React 19's wording), `yarn lint` 0. The test diff is the 11 imports and the one annotation. Commit `24622ec`.

**Checkpoint**: the game builds and tests green on React 19. The browser check is T025, after
every story, so the user switches stacks only once.

---

## Phase 3: User Story 2 - Shared validation keeps accepting and rejecting the same data (Priority: P1)

**Goal**: `packages/shared` on zod 4.3.5. Its schemas accept, reject and return what they did on
zod 3 and keep their own messages, within the exceptions in spec FR-004.

**Independent Test**: the parity tests, committed on zod 3, pass on zod 4 without an edit, and
they fail with T016's fix reverted.

### Parity tests, on zod 3 (before the bump)

Each test file asserts, per case, the following:

- whether the input is accepted;
- the returned data, compared with `toEqual`;
- the exact text where the schema writes its own message (`.min(n, '…')`, `errorMap`, `.refine`
  messages);
- only the rejection and the field path where the message is zod's own.

The cases cover a valid fixture per schema, and then for every field:

- missing, `null` and the wrong type;
- an empty string;
- below and above its limits;
- a bad enum value, regex, email, URL or datetime;
- a float where an integer is expected, asserting the rejection only.

They also cover every `.refine` trip, and the create and update schemas with partial input. They
leave out what spec FR-004 accepts as different: zod's own texts and codes, integers above 2^53,
the messages of an out-of-range float, padded URLs, ±Infinity and `Date` objects.

- [x] T007 [P] [US2] `packages/shared/src/schemas/team.test.ts`: `stadiumSchema`, `teamSchema`
      (including the `abbreviation` upper-casing and the hex colors), `teamStatsSchema` and its
      refine ("Total games (wins + losses + ties) cannot exceed 17"), and the create and update
      schemas.

  Done: 149 cases, green on zod 3.25.76.

- [x] T008 [P] [US2] `packages/shared/src/schemas/player.test.ts`: `playerSchema` ("Invalid
      position"), `playerStatsSchema` with its four refines and its defaults, `playerRatingsSchema`,
      and the create and update schemas. `updatePlayerStatsSchema` given
      `{ playerId, seasonId, passingYards: 10 }` returns exactly that object, with no stat filled
      in.

  Done: 378 cases, green on zod 3.25.76, including every defaulted stat filled with 0 and the update schema returning only what it gets.

- [x] T009 [P] [US2] `packages/shared/src/schemas/game.test.ts`: `seasonSchema`, `gameSchema`,
      `playSchema`, `teamGameStatsSchema` and `gameSummarySchema` with their enum messages and
      refines, and the create and update schemas. `updateTeamGameStatsSchema` given `{ id }` plus one
      stat returns exactly that object.

  Done: 243 cases, green on zod 3.25.76.

- [x] T010 [P] [US2] `packages/shared/src/schemas/user.test.ts`: `userSchema` (username regex,
      email, `avatarUrl`, `lastLoginAt`), `userSettingsSchema` (theme, difficulty and game speed
      messages), `savedGameSchema`, and the create and update schemas.

  Done: 127 cases, green on zod 3.25.76.

- [x] T011 [P] [US2] `packages/shared/src/utils/validation.test.ts`: add a `validatePartial` case on
      an object with a `.default()` field. A partial input comes back without the default filled
      in. Existing cases stay untouched.

  Done: one case, `validatePartial` on an object with `.default(0)` and `.optional().default(0)` fields returns `{ name }` only.

- [x] T012 [US2] `yarn workspace @endzone/shared run test` on zod 3.25.76: all green. Commit the test
      files alone (`test(red-47): …`). This commit is the reference: no later commit edits these
      files (quickstart step 4).

  Done: shared 937 passed on zod 3.25.76 (39 before), `tsc --noEmit`, ESLint and Prettier clean. Commit `7875fbd`, the test files alone.

### The bump

- [x] T013 [US2] `packages/shared/package.json`: `zod` 4.3.5; `yarn install`. Run the shared tests
      and record what fails, as evidence that the tests catch it:
  - the enum messages (`errorMap` ignored);
  - `validate` and `getValidationErrors` (`ZodError.errors` gone);
  - the update schemas returning zeros.

  Done: `yarn.lock` changes 2 lines (zod 4.3.5 was already locked for the website); same install warnings. 72 of 937 shared tests fail: the 11 enum messages become zod's text (`Invalid option: expected one of "light"|"dark"|"system"`), `validate` and `getValidationErrors` throw (`errors` gone; 8 tests in `validation.test.ts`), and `updatePlayerStatsSchema`, `updateTeamGameStatsSchema` and `validatePartial` return every missing stat as 0.

- [x] T014 [US2] `errorMap: () => ({ message: 'X' })` → `error: 'X'`, same text, at
      `packages/shared/src/schemas/game.ts:52,113,169`, `player.ts:51`, `team.ts:35,38,64,67`
      and `user.ts:53,57,60` (research R5, fix 1).

  Done: 11 replacements, texts unchanged.

- [x] T015 [US2] `packages/shared/src/schemas/partialWithoutDefaults.ts`:
      `partialWithoutDefaults(schema)` returns the object with each `ZodDefault` field replaced by
      `field.removeDefault()`, then `.partial()`, typed as
      `ZodObject<{ [K in keyof T]: ZodOptional<T[K]> }>`. Use it for `updatePlayerStatsSchema`
      (`player.ts:173`) and `updateTeamGameStatsSchema` (`game.ts:237`), keeping their
      `.required(...)` calls (research R5, fix 3).

  Done: the builder rebuilds the shape through `schema.extend` so the object's own config stays, then `.partial()`; zod 4's `.partial()` already refuses an object with refinements, as zod 3's type did.

- [x] T016 [US2] `packages/shared/src/utils/validation.ts`: `.errors` → `.issues` (lines 32 and
      98); `validatePartial` uses `partialWithoutDefaults` and its return type follows (research
      R5, fixes 2 and 3).

  Done: `validatePartial` returns `ValidationResult<z.infer<ReturnType<typeof partialWithoutDefaults<T>>>>`. Shared `tsc --noEmit` 0; 937 passed on zod 4.3.5.

- [x] T017 [US2] Proof:
  - the shared tests pass, and `git diff <T012 commit> -- 'packages/shared/src/**/*.test.ts'` is
    empty;
  - with T015's builder swapped back to `.partial()`, the update-schema cases fail by returning
    zeros; restore it;
  - `npx tsc --noEmit` passes in `packages/shared` and `packages/backend`;
  - `yarn workspace @endzone/backend run build` and `yarn workspace @endzone/backend run test`
    pass. For the two known flakes, see T023.

  Commit.

  Done: `git diff 7875fbd -- 'packages/shared/src/**/*.test.ts'` is empty; 937 passed. With the builder returning `schema.partial()`, 5 tests fail (both update schemas and `validatePartial`), the stats coming back as 0; builder restored. `npx tsc --noEmit` 0 in shared and backend; backend `build` 0. Backend tests: 1,446 passed and 3 skipped with 1 failure, the `weekInProgress` "finishes every background game when the week is accelerated" 30 s timeout at load average 43; that file alone passed 3/3 twice in 5 s. Commit `d05dbbd`.

**Checkpoint**: shared, backend and frontend are on the new versions. The website is still on its
own folder.

---

## Phase 4: User Story 3 - One dependency tree (Priority: P2)

**Goal**: one version per library in every manifest, and the website on the root tree.

**Independent Test**: quickstart steps 2 and 3.

Depends on US1 and US2: React and zod must already match the website's versions before its folder
goes.

- [x] T018 [US3] `packages/backend/package.json`: `@supabase/supabase-js` 2.90.1.
      `packages/website/package.json`: remove `installConfig` (`hoistingLimits`). Run
      `yarn install`, then quickstart step 2 (nine lines, all `ok`) and step 3 (no `hoistingLimits`;
      no `react`, `react-dom`, `next`, `zod` or `@supabase` in `packages/website/node_modules`; about
      16 MB, research R2).

  Done: `yarn install` exits 0 with the same warnings; `yarn.lock` drops the supabase-js 2.89.0 entries (1 line in, 63 out). Step 2 prints nine lines, all `ok`. Step 3: no `hoistingLimits`; none of `react`, `react-dom`, `next`, `zod`, `@supabase` in `packages/website/node_modules` (Next 16.1.1 resolves from the root); 17 MB, was 520 MB, holding `@esbuild`, `@types/node`, `@vitest`, `esbuild`, `estree-walker`, `tinyexec`, `vite` and `vitest`. `yarn why` lists frontend and website on React 19.2.3, shared and website on zod 4.3.5, and zod 3.25.76 only under TanStack Router's generator and plugin and `eslint-plugin-react-hooks`.

- [x] T019 [P] [US3] Docs that describe the old setup (research R8):
  - `README.md:5`: React 19;
  - `README.md:112`: the website shares the repository's dependencies;
  - `CLAUDE.md:100`: React 19;
  - `CLAUDE.md:169-170`: drop "its dependencies stay in its own `node_modules`
    (`hoistingLimits`)" and keep the App Router exception.

  Commit with T018.

  Done: the four places, plus the README line that follows (rewrapped). Committed with T018 in `f88fbc4`.

---

## Phase 5: User Story 4 - The website stays the same (Priority: P2)

**Goal**: the website on the shared tree looks and behaves as published.

**Independent Test**: quickstart step 6.

- [x] T020 [US4] Website gates on the shared tree: `yarn workspace @endzone/website run typecheck`,
      `run test` (7 passed) and `run build` (`next build`).

  Done: `typecheck` 0, `test` 7/7, `build` 0 (Next.js 16.1.1, the same four routes).

- [x] T021 [US4] Quickstart step 6, run from this worktree:
  - start `npx next dev -p 3100` in `packages/website`;
  - the home page matches redzoneboss.com in both languages;
  - a test signup shows the confirmation and lands in the local `public.newsletter_signups`;
  - a repeated email gets the same answer as on the published site.

  Stop the server and delete the test row.

  Done: `next dev -p 3100` (Next.js 16.1.1, root tree, `.env.development.local`) and redzoneboss.com loaded at 1280×900 with `Accept-Language` en-US and pt-BR: the rendered text of the two sites is identical in each language, and the screenshots match apart from Next's dev-mode badge. Console: no error, one Next `Image` `sizes` warning from site code this branch does not touch. A signup ("Teste Red Quarenta Sete") shows "✅ Successfully signed up! You will receive updates soon." (POST 200), and the row is in the local `public.newsletter_signups` (`en-US`, `website`). The same email again answers 200 `{"success":true,"message":"You are already signed up!"}` with still one row. The published site was not sent a signup: its answer comes from `app/api/signup/route.ts`, which this branch leaves as it is (`git diff main -- packages/website` is the manifest only). Server stopped, row deleted.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T022 Run `yarn prettier --write` on the files this branch changed, then
      `yarn prettier --check .`.

  Done: every file this branch changed was already formatted except this `tasks.md`. `yarn prettier --check .` flags only the untracked tool output (`.claude-flow/`, `.swarm/`, `.claude/proven-config.json`) that CI does not have.

- [x] T023 Run every gate at the tip (quickstart step 1), each judged by its exit code through
      `rtk proxy`: `yarn install --immutable`, `yarn lint`, `yarn prettier --check .`,
      `yarn typecheck`, `npx tsc --noEmit -p .` in `packages/frontend`, `yarn lint:arch`,
      `yarn build` and `yarn test`. Compare the totals with T001: the frontend stays at 885, the
      shared count grows only by the new tests, the website stays at 7, and the backend matches.
      If "keeps QB sneaks for short yardage" or the `matchEngine` "No possession established" sweep
      fails, rerun that file alone. Never loosen either one (research R8).

  Done at `f88fbc4`, each by exit code: `yarn install --immutable` 0, `yarn lint` 0, `yarn prettier --check .` (T022), `yarn typecheck` 0, frontend `npx tsc --noEmit -p .` 0, `yarn lint:arch` 0, `yarn build` 0. `yarn test`: backend 1,446 passed and 3 skipped with 1 failure, the `matchEngine` "No possession established" sweep at its 30 s timeout (load average 29); that file alone passed 17/17, the sweep in 2.6 s. Then shared 937 (39 plus the 898 parity cases), frontend 885 and website 7, as in T001.

- [x] T024 Self-review `git diff main`. Every hunk maps to an FR in a scope map recorded under this
      task. Test files change only in imports and type annotations, apart from the new parity
      tests. No tool folders are staged (`.claude-flow`, `.swarm`, `ruvector.db`; check
      `git diff --cached --stat`).

  Done: scope map of `git diff main`:

  | File                                                                                      | Serves                                                          |
  | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
  | `packages/{frontend,backend,shared}/package.json`                                         | FR-001 (T003, T013, T018)                                       |
  | `packages/website/package.json`                                                           | FR-002 (T018)                                                   |
  | `yarn.lock`                                                                               | FR-001, FR-002                                                  |
  | `packages/frontend/src/routes/*.test.tsx` (11), `components/ui/input/input.test.tsx`      | FR-003, FR-006: one type import or annotation each (T004, T005) |
  | `packages/shared/src/schemas/{team,player,game,user}.test.ts`, `utils/validation.test.ts` | FR-004, new cases only (T007–T011)                              |
  | `packages/shared/src/schemas/{game,player,team,user}.ts`                                  | FR-004 (T014, T015)                                             |
  | `packages/shared/src/schemas/partialWithoutDefaults.ts`                                   | FR-004 (T015)                                                   |
  | `packages/shared/src/utils/validation.ts`                                                 | FR-004 (T016)                                                   |
  | `README.md`, `CLAUDE.md`                                                                  | FR-001, FR-002 (T019)                                           |
  | `specs/047-single-library-versions/`                                                      | this spec                                                       |

  Existing test files lose no line apart from the one annotation in `input.test.tsx`;
  `eslint-legacy-debt.json` is untouched; no tool folder is tracked or staged.
  `utils/validation.ts` imports `../schemas/partialWithoutDefaults`, the only cross-folder import
  in shared: shared has no path alias, and `@/` would resolve to the consuming workspace's `src`.

- [x] T025 Quickstart step 5, the game in the browser (US1, FR-003, SC-004). The user stops the
      `main` stack and runs `yarn dev` from this worktree; agents never start it. Sign in with the
      local account and go through each screen of T002:
  - HQ, roster, schedule and standings;
  - a live game until "Simulate instantly", without clicking Continue to Next Week;
  - the Filter icon (the new rounded drawing, the one accepted change);
  - the gradient buttons and the team-card hover.

  Pass means no console error and a match with T002's references. Then the user moves the stack
  back to `main`.

  Done: the user switched `yarn dev` to this worktree (React 19.2.3 served). Same session, viewport and
  account:
  - home, login, signup, HQ, schedule and the team picker are pixel-identical to T002, the hovered team
    card too (same class string, `hover:border-opacity-80`);
  - roster (51 px) and records (33 px) differ only in the Filter icon, now the rounded Funnel; home and
    standings differ by one anti-aliased pixel in the Users icon, which lucide re-authored with the same
    shape (research R6);
  - page text is identical on all nine screens. Ignoring the inner shapes of icons and the
    `aria-hidden="true"` lucide now adds, the only class change is `lucide-filter` → `lucide-funnel`
    (roster and records); every other element keeps its classes under tailwind-merge 3;
  - live game: the same game restarted at the coin toss (R12), plays arrived over `/play` (all 200), the
    play-by-play shows the Funnel beside "All Teams", a 4th-down prompt was answered, and "Sim to End"
    finished it through `/finish` (GB 31–20 TB). Continue to Next Week was not clicked;
  - console: 0 errors, the same single warning as on `main`.

  Differences seen that are not this branch's:
  - the live screen's week panel showed scores only (no quarter, progress or highlights): after the
    backend restart of the stack switch, the other week 1 games are `in_progress` in the database and
    no worker is rebuilt for them, so every `/play` returns `week: []`
    (`workerOrchestrationService.ts:42-47`, `backgroundGameSimulationFacade.ts:170-178`);
  - the 4th-down card's values (down, distance, spot, option titles) are `text-white` on a light card in
    the light theme (`tacticalPrompts.tsx:167-223`), as the play-by-play rows on `main`;
  - `vite` warns that the 11 route tests in `src/routes/` contain no route; the route generator gives the
    same 11 warnings on `main`'s routes (`routeFileIgnorePattern` skips only `api` and `__root`).

  The user moves the stack back to `main`.

- [x] T026 Record the quickstart results under each task and push (the pre-push hook must print test
      totals). Open the PR with the title
      `RED-47: Uma versão de cada biblioteca no monorepo (jogo para React 19 e zod 4)`.

  Done: pushed at `d838335`; the pre-push hook printed backend 1,447 and 3 skipped, frontend 885, shared 937, website 7, and passed `yarn lint:arch`. PR #16. Findings outside this issue went to the backlog: RED-48 (route test warnings), RED-49 (week panel after a backend restart), RED-50 (light theme text in the live game), RED-51 (development React in the local build, `vendor` chunk).

- [ ] T027 After the merge (US4, SC-005), this step is the user's: `yarn deploy:website`, then a
      look at redzoneboss.com and a live signup.

---

## Dependencies & Execution Order

- **Setup**: T001 → T002. T002 needs the user's `main` stack and must happen before T025.
- **US1 (T003–T006)**: T003 first; T004 and T005 in parallel; T006 last.
- **US2 (T007–T017)**:
  - T007–T011 can be written while US1 runs, since they need only zod 3, which US1 does not touch;
  - T012 must be committed before T013;
  - after T013, run T014 → T015 → T016 → T017 in order (T014 and T015 both edit `game.ts` and
    `player.ts`).
- **US3 (T018–T019)**: after US1 and US2.
- **US4 (T020–T021)**: after US3.
- **Polish**: T022 → T023 → T024 → T025 → T026. T027 comes after the merge.

## Parallel Example

```bash
# While US1's install and type fixes run, write the parity tests on zod 3:
Task: "packages/shared/src/schemas/team.test.ts (T007)"
Task: "packages/shared/src/schemas/player.test.ts (T008)"
Task: "packages/shared/src/schemas/game.test.ts (T009)"
Task: "packages/shared/src/schemas/user.test.ts (T010)"
Task: "packages/shared/src/utils/validation.test.ts validatePartial case (T011)"

# US1's two type fixes:
Task: "import type { JSX } in the 11 route tests (T004)"
Task: "input.test.tsx ref type (T005)"
```

## Implementation Strategy

- **One PR** for the issue. Commit at each checkpoint: US1, then US2's tests, then US2's bump
  and fixes, then US3 with its docs. Polish fixes go in their own commits.
- **MVP**: US1 and US2 are both P1. Each leaves the repository green on its own: US1 moves only
  the frontend, and US2 moves only shared. US3 needs both, and US4 checks that the website
  survives US3.
- **Stop and ask** when a gate fails for a reason research.md does not explain, or when a
  screen differs from its reference in anything other than the Filter icon. Never loosen a test
  or add a lint exemption (FR-006).
