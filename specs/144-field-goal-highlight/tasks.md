---
description: 'Task list for RED-144: kicks show their highlight on the field, with the team logo'
---

# Tasks: Kicks Show Their Highlight on the Field, with the Team's Logo

**Input**: `specs/144-field-goal-highlight/` (spec.md, plan.md, quickstart.md)

**Tests**: required (constitution II). Each story's tests are written first and seen failing, and T009 proves each one fails with its part reverted.

**Conventions**:

- `G/` stands for `packages/website/game/`.
- Run tests with `yarn workspace @endzone/website run vitest run <path relative to packages/website>`.
- Follow `docs/STYLE_GUIDE.md`. Add no comment that narrates a task or cites an issue key; a comment is only for a non-obvious why.
- Never run the dev server.
- Do not change the server, `packages/shared`, `G/lib/gamePlay/bigWords.ts`, the play-by-play (`G/lib/gamePlay/playRow.ts`) or the caption.

## Phase 1: Setup

- [x] T001 Baseline: run `G/components/liveGameUi/fieldVisualization` and `G/components/liveGameUi/highlightReplay`. Both must be green. `git status` must show only `specs/144-field-goal-highlight/`.

## Phase 2: User Story 1 - Every kick shows its badge on the field (P1)

- [x] T002 [US1] In `G/components/liveGameUi/fieldVisualization/fieldVisualizationKicks.test.tsx`, write the tests first and see them fail:
  - the owner's play: `kind: 'field_goal'`, label `19-YARD FIELD GOAL`, `sketch('field_goal')`, `playType: 'field_goal'`, path kick from 91 to 110, no `decisive`. After about 1700 ms, the field shows `field-players` and the text `FG GOOD · 19 YDS`;
  - the same kick from 70 to 110 shows `FG GOOD · 47 YDS`;
  - a punt drawn with players shows its badge (`replay-badge`);
  - a run drawn with players (a scrimmage formation sketch, kind `big_play`) shows no `replay-badge`.

  Change the existing assertions that `highlight-replay` is absent over a kick so they also expect `replay-badge` where the kick has one. Keep `highlight-replay` absent: the ball-only replay must not be drawn over players.

- [x] T003 [US1] Add `G/lib/gamePlay/badgeParts.ts`, a scene badge as `WordPart[]`, with a unit test. Use it in `replayStage.tsx` for the screen reader's text, which must not change.
- [x] T004 [US1] In `G/components/liveGameUi/fieldVisualization/components/sketchBigWord/sketchBigWord.tsx`, draw `ReplayBadge` for kick formations (`KICK_FORMATIONS`: `field_goal`, `punt`, `kickoff`) when the scene has a badge and the word is not showing. The status reads the badge's text when no word shows. T002 passes.

## Phase 3: User Story 2 - Highlights show the team's logo (P2)

- [x] T005 [US2] Write `G/components/liveGameUi/highlightReplay/components/teamLine/teamLine.test.tsx` first and see it fail:
  - a team part with a logo renders an image with alt = the team's full name;
  - one without a logo renders the abbreviation;
  - a logo that fails to load (fire `error`) falls back to the abbreviation;
  - text parts render as text.
- [x] T006 [US2] Add `G/components/liveGameUi/highlightReplay/components/teamLine/` (`teamLine.tsx`, `types.ts`, and a `components/teamLogo/teamLogo.tsx` sub-component with the `onError` fallback; the dark-theme variant comes through `teamLogoForTheme`). T005 passes.
- [x] T007 [US2] Render the parts through `TeamLine`:
  - `ReplayBadge` takes `parts` and `teamOf`, and its width counts a logo as 2 characters;
  - `BigWord` takes `line: WordPart[] | null` and `teamOf`;
  - `replayStage.tsx` and `sketchBigWord.tsx` pass the parts.

  Update the existing tests of these components that read the text. Add tests for a badge ("ATL +25 YARDS" becomes logo + "+25 YARDS") and for a big word's line, each with a logo and without one.

## Phase 4: Polish

- [x] T008 Run the game's highlight, field and live-game suites, then `yarn typecheck`, `yarn lint`, `yarn lint:arch`, and Prettier on the touched files.
- [x] T009 Revert check: run both reverts of quickstart §2, record their outputs below, and restore.
- [ ] T010 Browser check (quickstart §3) on the local stack: screenshots of a field goal badge, a punt badge and a logo in a badge or line, at 1440 px and 390 px, light and dark. If the local stack or a live game cannot be reached, say so below and do not mark this done.

## Dependencies

T001 → T002 → T003 → T004; T005 → T006 → T007; T004 and T007 → T008 → T009 → T010.

## Evidence

**Baseline (T001)**: `fieldVisualization` + `highlightReplay`: 8 files, 87 tests passed; `git status` showed only `specs/144-field-goal-highlight/`.

**First failures (before the code)**, `fieldVisualizationKicks.test.tsx` (12 tests, 3 failed):

- `shows the badge of the owner field goal from the 2 over its players`: `Unable to find an element with the text: FG GOOD · 19 YDS`
- `shows the badge of a field goal from the 30 over its players`: `Unable to find an element with the text: FG GOOD · 47 YDS`
- `shows the badge of a punt over its players`: `Unable to find an element by: [data-testid="replay-badge"]`
- `teamLine.test.tsx`: `Failed to resolve import "./teamLine"` (file absent).

A 47-yard kick is from 63 to 110 (`fieldGoalYards` is `to - from`), not 70 to 110, which reads 40.

**Revert check 1** (SketchBigWord stops drawing the kick badge): 3 failed, 225 passed.

- `shows the badge of the owner field goal from the 2 over its players` → `Unable to find an element by: [data-testid="replay-badge"]`
- `shows the badge of a field goal from the 30 over its players` → same
- `shows the badge of a punt over its players` → same

Also, drawing the badge for every formation (not only kicks) fails `shows no badge over a run drawn with its players`: `expect(element).not.toBeInTheDocument()`.

**Revert check 2** (`TeamLogo` always renders the abbreviation): 4 failed, 224 passed.

- `TeamLine > draws a team's logo with its full name when it has one` → `Unable to find an element with the alt text: Green Bay Packers`
- `TeamLine > falls back to the abbreviation when the logo fails to load` → `Unable to find an element by: [data-testid="team-line-logo"]`
- `BigWord > puts the team's logo in its line when it has one` → `Unable to find an element with the alt text: Atlanta Falcons`
- `ReplayStage, the badge > draws the team's logo in place of its abbreviation, ...` → `expect(received).toHaveAttribute()`

Both restored: 228 passed in `game/components/liveGameUi`.

**Suites and checks (T008)**: see the results appended below.

**Suite and checks (T008)**: `yarn workspace @endzone/website run test`: 684 files, 4030 tests passed. `yarn typecheck`, `yarn lint` and `yarn lint:arch` clean. Prettier clean on the touched files and the spec folder. `teamLabelCoverage.test.ts` lists `replayBadge.tsx` (measures width only) and `teamLogo.tsx` (the abbreviation fallback).

**T010**: not done (browser check left for the owner).
