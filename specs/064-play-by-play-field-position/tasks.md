# Tasks: The Play-by-Play Shows Where Each Play Started, on the Right Side

**Input**: `specs/064-play-by-play-field-position/` (spec, plan, research D1–D4, quickstart)

**Tests**: required; each fix ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-64`. Never start dev servers.

## Phase 1: Setup

- [x] T001 Record RED-63's merge on this branch in `specs/063-fourth-down-decision-leak/tasks.md`
      (T022: PR #26 and its CI; T023: merged as `465bc84`, the `main` run, the finish).

  **Done**: RED-63's T022 and T023 recorded in `specs/063-fourth-down-decision-leak/tasks.md`.

---

## Phase 2: User Story 1 - Each row shows where the play started (Priority: P1) 🎯 MVP

**Goal**: the row's spot is the line of the snap. **Independent Test**: a punt, a holding and a
missed field goal each show the spot they started from.

- [x] T002 [US1] In `packages/website/game/lib/gamePlay/executeBackendPlay.test.ts`, add a punt from
      the offense's own 31 (next down: the other team's own 17), a holding from the offense's own 17
      (next down: its own 9) and a missed field goal from the opponent's 30 (next down: the other
      team's own 37); assert the events' `fieldPosition` is "Own 31", "Own 17" and "Opp 30". Record
      that they fail on the untouched code.

  **Done**: on the untouched code the three cases got the next down's spot: `Own 17` for the punt from the 31, `Own 9` for the holding from the 17, `Own 37` for the missed field goal from the opponent's 30.

- [x] T003 [US1] In `packages/website/game/lib/gamePlay/executeBackendPlay.ts`, set
      `fieldPosition: fieldPositionLabel(play.yardLine)`. T002 passes.

  **Done**: T002 passes.

---

## Phase 3: User Story 2 - The side belongs to the team with the ball (Priority: P1)

**Goal**: the row prints "Own"/"Opp" after the offense's badge, never the home team's name.
**Independent Test**: an away team's play at "Own 17" in a Packers home game reads "at Own 17".

- [x] T004 [US2] In `packages/website/game/components/liveGameUi/playByPlayCommentary.test.tsx`, render
      an away team's play (Colts badge) with `fieldPosition` "Own 17" and `homeTeamName` "Packers";
      assert the row reads "at Own 17" and no "Packers 17". Record that it fails today.

  **Done**: fails on the untouched code; the row read the home team's name instead of `at Own 17`.

- [x] T005 [US2] In `playByPlayCommentary.tsx`, drop `FieldPositionDisplay` and print the label as
      it is. T004 passes.

  **Done**: T004 passes; `FieldPositionDisplay` is gone.

---

## Phase 4: User Story 3 - Descriptions name the teams that play (Priority: P3)

**Goal**: team ids in descriptions become their own names. **Independent Test**: `team-gb`,
`team-min` and `team-nep` in a Browns x Packers game read Packers, Vikings and Patriots.

- [x] T006 [US3] In `playByPlayCommentary.test.tsx`, render descriptions with `team-gb`, `team-min`
      and `team-nep` in a game with `homeTeamName` "Browns" and `awayTeamName` "Packers"; assert
      Packers, Vikings and Patriots. Record that it fails today.

  **Done**: fails on the untouched code (`team-gb` read as the home team, Browns; `team-nep` stayed raw).

- [x] T007 [US3] In `playByPlayCommentary.tsx`, remove the fixed `team-min`/`team-gb` lines, rename
      the map's `ne` key to `nep`, and drop the team names `PlayEvent` no longer needs. T006 passes.

  **Done**: T006 passes; `PlayEvent` takes only the event. The component went from 429 to 385 lines.

---

## Phase 5: Polish

- [x] T008 Revert T003, T005 and T007 one at a time and record which test fails, then restore.

  **Done**: each test exercises only its own fix and failed on the untouched code (T002, T004, T006). `game/components/liveGameUi` and `game/lib/gamePlay`: 182 passed; website typecheck and ESLint on the four files exit 0.

- [x] T009 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
      `yarn prettier --check .`, `yarn build`.

  **Done (2026-10-13)**: `yarn test`: backend 1,572 passed (3 skipped), shared 937, website 1,097. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn build` and `yarn prettier --check .` exit 0.

- [x] T010 Self-review `git diff origin/main -M` with a scope map (file → FR).

  **Done**: 10 files, no tool folder; the component lost 44 lines. Scope map:
  - FR-001, FR-005: `executeBackendPlay.ts` and its test.
  - FR-002, FR-003, FR-005: `playByPlayCommentary.tsx` (the label printed as it is) and its test.
  - FR-004, FR-005: `playByPlayCommentary.tsx` (team ids by the map, `nep`) and its test.
  - Records: `specs/064-play-by-play-field-position/`.

- [x] T011 With the owner's ok, the check in the running game (quickstart step 3).

  **Skipped by the owner's call (2026-10-13, "pode seguir")**: the check was tried on the owner's
  stack and blocked by an older bug, filed as RED-71.
  - Opening the CLE x GB page (week 3) reset the game, and fast speed played it to Final before the
    play-by-play (only in the pause modal) was opened.
  - A reload reset the finished game again. The backend's in-memory worker stayed completed, so the
    kickoff answered 409, every play 400, and the screen showed "Game Final" until a backend restart.
  - The reset also left that game's result in `team_stats` and `player_stats` (local only).

  The tests from T002, T004 and T006 cover the four rows of the issue.

- [x] T012 Push and open the PR "RED-64: Play-by-play mostra o lado do campo errado e a posição
      depois da jogada"; watch CI until green.

  **Done (2026-10-13)**: the push passed the pre-push hook (backend 1,572 passed with 3 skipped,
  shared 937, website 1,097, lint:arch). PR #27: Build Workspaces, Lint & Format, Migrations and
  the three test jobs passed; Supabase Preview skipped (no migration).

- [x] T013 After the owner merges, record it on the next branch and `/finish-issue RED-64`.

  **Done (2026-10-13)**: merged as `96e3d49`. The `main` run passed every job, Publish site
  included. Recorded on the RED-71 branch. `/finish-issue RED-64` removed the worktree and the
  local branch; the issue stays in Done in Linear (no `LINEAR_API_KEY` to delete it).

## Dependencies

T001 first; US1, US2 and US3 are independent (US2 and US3 share a file, so in order); T008–T013
last.
