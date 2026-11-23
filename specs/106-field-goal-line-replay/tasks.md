# Tasks: Goal-line defense and replay after a touchdown

**Input**: `specs/106-field-goal-line-replay/` (spec.md, plan.md)

**Tests**: required by the constitution (II); each fix's test is shown to fail without the fix.

## Phase 1: User Story 1 - The defense lines up inside the field at the goal line (P1)

- [x] T001 [US1] Scale the defense's slot depth by the room to the end line in `packages/league/src/domains/playSketch/fieldStarters.ts`; test in `fieldStarters.test.ts` (from the 3, every defender at least a yard short of the end line; from midfield, unchanged) and in `sketchPlay.test.ts` (a goal-line snap keeps every key inside the field)

## Phase 2: User Story 2 - Replay the touchdown while the try and kickoff are on the field (P1)

- [x] T002 [US2] Keep the last highlight with a sketch in `packages/website/game/components/liveGameUi/broadcastFieldCard/useSketchReplay.ts` and pass it with the replay; draw it in `fieldVisualization.tsx` while the replay runs, on its own side of the field
- [x] T003 [US2] Tests in `broadcastFieldCard/sketchReplay.test.tsx`: after a sketched play, with an extra point on the field, Replay is offered and the replay draws the players; a newer sketched play replaces it

## Phase 3: The big word over a play with players (owner's report, 2026-11-21)

- [x] T005 Since RED-21 a run or pass drawn with its players lost TOUCHDOWN (and INTERCEPTED, FUMBLE) across the field, which only the ball-only replay wrote. `fieldVisualization/components/sketchBigWord/sketchBigWord.tsx` writes the word over the players on the ball-only replay's clock; test in `fieldVisualization.test.tsx` (a touchdown pass drawn with its players shows TOUCHDOWN), shown to fail without the layer

## Phase 4: Polish

- [ ] T004 Full suite, typecheck, lint, prettier; commit, push, PR `RED-106: Campo com jogadores: defesa na linha de gol e replay depois do touchdown`, `yarn ci:local` (when the owner asks)
