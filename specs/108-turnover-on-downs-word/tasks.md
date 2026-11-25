# Tasks: TURNOVER ON DOWNS across the field

**Input**: `specs/108-turnover-on-downs-word/` (spec.md, plan.md)

**Tests**: required by the constitution (II); each is shown to fail without the change.

## Phase 1: User Story 1 - A stopped 4th down says so (P1)

- [x] T001 [US1] `bigWordOf` spells a turnover on downs TURNOVER ON DOWNS in the defense's colors, and `wordLineOf` writes "<defense> · BALL AT <spot>"; tests in `bigWords.test.ts`
- [x] T002 [US1] Test in `fieldVisualization.test.tsx`: a turnover on downs drawn with its players shows the word

## Phase 2: Polish

- [x] T003 Full suite, typecheck, lint, prettier; commit, push, PR `RED-108: Campo: faixa de turnover on downs`, `yarn ci:local`
