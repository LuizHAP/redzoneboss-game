---
description: 'Task list for RED-146: AI teams stay under the salary cap after the draft'
---

# Tasks: AI Teams Stay Under the Salary Cap After the Draft

**Input**: Design documents from `specs/146-ai-cap-after-draft/`

**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: required (constitution II and CLAUDE.md's bug-fix policy). The rule's tests are written first and seen failing, and T008 proves they fail with the fix reverted.

**Organization**: `L/` stands for `packages/league/src/`. Tests run with `yarn workspace @endzone/league run test <path relative to packages/league>`. Product code under `L/` does not change: only `L/testing/` and test files. Add no comment that narrates a task or cites an FR or task ID. Never run the site's dev server.

## Format: `- [x] T001 [P] [US1] description with path`

## Phase 1: Setup

- [x] T001 Baseline: `yarn workspace @endzone/league run test src/services/draft` green. Time `src/services/draft/requiredPositionsAfterDraft.test.ts` alone (SC-004 baseline). `git status` shows only `specs/146-ai-cap-after-draft/` and the throwaway probe `L/services/draft/capProbe.test.ts`.

## Phase 2: User Story 1 - Every AI team is within the cap after each draft (P1)

### Tests first

- [x] T002 [US1] Write `L/testing/capOveragesForTest.test.ts` with these cases:
  - a team over the cap only by a veteran-minimum signing it made in an earlier draft is accepted;
  - a team over the cap by a non-minimum player is flagged with the amount;
  - an own player re-signed at the veteran minimum is accepted;
  - a veteran-minimum signing whose salary rises loses the exception;
  - a signing who moves to another team loses it on the old team;
  - the skipped (coach's) team is never reported.

  Run it and see it fail, because the helper does not exist yet.

### Implementation

- [x] T003 [US1] Write `L/testing/capOveragesForTest.ts` with `minimumSigningsAfterDraft` and `capOverages` as in plan.md (Design). T002 passes.
- [x] T004 [US1] Write `L/testing/seededUuidForTest.ts`, a seeded RFC 4122 v4 generator with `reseed(seed: string)` and `v4()`.
- [x] T005 [US1] Write `L/services/draft/capCarryOver.test.ts`: one seeded career, every AI payroll at the cap before draft 1, then draft 1, the offseason and draft 2. It asserts that at least one AI team entered draft 2 over the cap, and that `capOverages` reports none after it.

## Phase 3: User Story 2 - A failing career can be replayed (P1)

- [x] T006 [US2] Change `L/services/draft/requiredPositionsAfterDraft.test.ts`:
  - mock `uuid`'s `v4` with `seededUuidForTest`;
  - take the run seed from `CAREER_SEED`, or draw one at random;
  - reseed with `${runSeed}:${careerIndex}` before each career;
  - keep the team and salary in the `before` snapshot;
  - replace the cap check with the two helpers, carrying the set across years;
  - prefix every failure line with `seed <runSeed>` and log the replay command when anything fails.

  The message wording `is over the cap beyond its veteran-minimum newcomers` stays.

- [x] T007 [US2] Check the replay: in a scratch edit, lower the cap passed to `capOverages`, run the test and the printed `CAREER_SEED` command twice, and compare the failure lists, which must be identical. Undo the scratch edit.

## Phase 4: Polish

- [x] T008 Revert check: make `minimumSigningsAfterDraft` count only the current draft's newcomers. T002's carried and re-sign cases and T005 must fail. Restore it, and both must pass. Record the output below.
- [x] T009 Stress replay (SC-002): run the throwaway probe with the new rule on 8 seeded careers × 5 drafts, every AI payroll at the cap. Expect 0 overages. Record the result below, then delete `L/services/draft/capProbe.test.ts`.
- [x] T010 Full checks: `yarn workspace @endzone/league run test`, `yarn typecheck`, `yarn lint`, and `yarn prettier --check` on the touched files. Time the multi-career test against T001 (SC-004).

## Dependencies

T001 → T002 → T003 → T005; T004 → T005 and T006; T003 → T006 → T007 → T008 → T009 → T010.

## Evidence

- **T001 baseline (2026-12-03)**: `src/services/draft` green, 5 files and 24 tests. Multi-career test alone: 32.0 s.
- **T002**: the unit test failed first with `Cannot find module './capOveragesForTest'`.
- **T005**: on the first try the test failed on its own guard. With the cap raised only before draft 1, this seed's offseason brought every team back under the cap, so no AI team entered draft 2 over it. The test now raises payrolls before every draft and checks the first draft that an AI team enters over the cap. It passes in about 2 s, and its `expect.fail` guard did not fire.
- **T007 replay**: with the cap check lowered by 30 million in a scratch edit, a run drew seed 199860497 and printed `replay: CAREER_SEED=199860497 yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts`. Two runs with that seed listed the same 807 failures, line for line, as the first run. The scratch edit was undone. The seed is also in the test's title, so a run that times out still shows it.
- **T008 revert check**: `minimumSigningsAfterDraft` was made to count only the current draft's newcomers, ignoring `previous` and salary changes. Three tests then failed:
  - "accepts a team still over the cap only by a veteran-minimum signing from an earlier draft" (`expected Map{ 'team-a' => 1 } to deeply equal Map{}`);
  - "accepts a team's own player re-signed at the veteran minimum";
  - `capCarryOver.test.ts`, with `team-mia` and one other team over the cap.

  Restored, all pass.

- **Review follow-up**: the review found that the team-change clause had no test of its own. It was mutated to `signed = held?.salary !== player.salary`, and the new case "counts a player who joins another team at the veteran minimum as its signing" fails, along with the carried case. Restored, 7 of 7 pass. `capCarryOver.test.ts` now fails with the original wording (`year N: team-x is over the cap beyond its veteran-minimum newcomers`).
- **T009 stress replay (SC-002)**: 8 seeded careers × 5 drafts, with every AI payroll set to the cap before each draft. Under the old rule there were 92 overages, all on teams that entered the draft over the cap. Under `capOveragesForTest` there were 0. The probe `L/services/draft/capProbe.test.ts` was deleted.
- **T010 checks**:
  - `yarn workspace @endzone/league run test`: 386 files and 2034 tests, all passed.
  - `yarn typecheck` green.
  - ESLint on the touched files and `yarn lint:arch` clean.
  - Prettier clean.
  - Multi-career test (SC-004): 32.6 s alone against the 32.0 s baseline, and 44.0 s and 38.7 s when other suites ran beside it.
