# Tasks: Division tables ordered like the playoff seeds

**Input**: spec.md, plan.md, research.md, quickstart.md

**Tests**: bug fix, so each test is shown to fail with the fix reverted (constitution II).

## Phase 1: Tests that fail today

- [ ] T001 [US1] Pin the issue's records (7-9-0 vs 7-8-1, 9-6-1 vs 9-5-2) to the seeds' order in `packages/league/src/domains/standings/standingsCalculatorService.test.ts` (FR-001, FR-003, FR-004)
- [ ] T002 [US1] [US2] Rewrite the point-differential test in `packages/league/src/domains/hub/buildDivisionTable/buildDivisionTable.test.ts` to keep the server order for the issue's cases (FR-002, FR-005, FR-006)
- [ ] T003 [US1] Add the same case to `packages/website/game/components/standings/divisionStandings/divisionStandings.test.tsx` (FR-001, FR-006)

## Phase 2: Fix

- [ ] T004 [US1] [US2] Stop re-sorting in `buildDivisionTable.ts` and `divisionStandings.tsx`; delete `packages/shared/src/utils/divisionOrder/` (FR-001..FR-005)

## Phase 3: Polish

- [ ] T005 Show T002 and T003 fail with the sort restored, then pass; run `yarn test`, `yarn typecheck`, `yarn lint` for shared, league and website
- [ ] T006 Run quickstart.md, including the browser check
