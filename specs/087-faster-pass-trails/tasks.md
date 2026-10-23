# Tasks: A Quicker Pass on the Field, and the Drive's Trails Fading Behind It

**Input**: [spec.md](spec.md), [plan.md](plan.md)

## Phase 1: User Story 1 - A pass plays out quicker (P1)

- [x] T001 [US1] `PASS_AIR_MS` 450 and `catchRunMs` in `game/lib/gamePlay/replayTimeline.ts`, used
      after an air segment in `replayScene.ts` (FR-001)
- [x] T002 [US1] `HIGHLIGHT_REPLAY_MS` 2000 in `replayLength.ts`; word minimum 900 ms and the
      quarter's end word in `sceneWords.ts` (FR-002)
- [x] T003 [US1] Tests at the new timings: `replayTimeline`, `replayScene`, `sceneWords`,
      `playScenes`, `fieldGoalScene`, `replayLength`, `replayStage`

## Phase 2: User Story 2 - The drive builds on the field (P2)

- [x] T004 [US2] `nextTrails` and its test in `game/lib/gamePlay/playTrails.ts` (FR-003, FR-004)
- [x] T005 [US2] `usePlayTrails` in `game/hooks/usePlayTrails/usePlayTrails.ts`
- [x] T006 [US2] `ReplayGhost`, `ReplayShadowFilter`, `replayColorsOf`, `replayFieldSize`; `HighlightReplay`
      draws the trails under the stage; test in `highlightReplay.test.tsx`

## Phase 3: Delivery

- [ ] T007 Website suite, typecheck, lint, lint:arch, prettier
- [ ] T008 OpenQodex, push, PR, `yarn ci:local`
- [ ] T009 After the deploy: the owner watches a drive at fast
