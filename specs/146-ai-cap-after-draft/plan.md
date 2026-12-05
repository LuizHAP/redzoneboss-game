# Implementation Plan: AI Teams Stay Under the Salary Cap After the Draft

**Branch**: `lpansarini/red-146-time-da-ia-as-vezes-fica-acima-do-teto` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/146-ai-cap-after-draft/spec.md`

## Summary

The multi-career test fails at random with an AI team "over the cap beyond its veteran-minimum newcomers". A seeded stress replay found the cause (research R0). RED-142 lets an AI team go over the cap with veteran-minimum signings, and those players stay under contract into the next draft. The test only excuses the current draft's veteran-minimum newcomers, so it flags a roster that follows the owner's rule.

The fix is in the tests, and the game does not change (R1):

- a pure helper applies RED-142's exception across seasons;
- a seeded integration test reproduces the carried overage;
- the multi-career test uses the helper and gets a seeded, replayable id generator (R2).

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Vitest, Drizzle ORM, PGlite (`@endzone/database/testing/testDatabase`), `uuid`

**Storage**: none changed; tests run on the in-memory PGlite database built from the migrations

**Testing**: `yarn workspace @endzone/league run test <path>`

**Target Platform**: the league package's test suite (pre-push and `yarn ci:local`)

**Project Type**: monorepo package (`packages/league`)

**Performance Goals**: the multi-career test grows by at most about 10% (SC-004); the new integration test runs 1 career × 2 drafts

**Constraints**: no product code changes; no migration; the coach's team untouched; no new dependency

**Scale/Scope**: 2 new test helpers, 2 new test files, 1 changed test file

## Constitution Check

- **I. Spec-Driven from Linear**: RED-146 → `specs/146-ai-cap-after-draft`. The original issue is copied verbatim. PASS.
- **II. Tested Rules (non-negotiable)**: the change is the rule check itself. The helper has a unit test. The integration test reproduces the carried overage, and both fail with the fix reverted (R3, task T008). PASS.
- **III. Code Organization**: camelCase files named for what they do, kept in `testing/` as the other `...ForTest` helpers are. No index files, no barrels. Each file is well under 150 lines. PASS.
- **IV. Server-Authoritative, Deterministic Simulation**: unchanged. The seeded id generator makes the test more deterministic, not less. PASS.
- **V. Isolated Environments and Versioned Data**: no data, no migration. PASS.
- **VI. Measured Features**: no player-facing change. No events (spec, Measurement). PASS.

Post-design re-check: unchanged, all PASS.

## Project Structure

### Documentation (this feature)

```text
specs/146-ai-cap-after-draft/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

There is no data-model.md or contracts/: no entity or interface is added.

### Source Code (repository root)

```text
packages/league/src/
├── testing/
│   ├── capOveragesForTest.ts          # new: RED-142's cap exception across seasons
│   ├── capOveragesForTest.test.ts     # new: unit test of the rule
│   └── seededUuidForTest.ts           # new: seeded uuid v4 for replayable careers
└── services/draft/
    ├── capCarryOver.test.ts           # new: seeded reproduction of the carried overage
    └── requiredPositionsAfterDraft.test.ts  # changed: uses both helpers, prints the replay seed
```

**Structure Decision**: test-only change in `packages/league`. The helpers sit next to the existing `...ForTest` helpers in `testing/`.

### Design

**`capOveragesForTest.ts`**

- `type Holding = { playerId: string; teamId: string | null; salary: number }`, with the type in the same file, since it is a test helper with one type.
- `minimumSigningsAfterDraft(previous: ReadonlySet<string>, before: ReadonlyMap<string, Holding>, after: readonly Holding[], minimumSalary: number): Set<string>`. It returns the players who are veteran-minimum signings after this draft:
  - it starts from `previous`;
  - it drops any player whose team or salary changed;
  - it adds any player whose team or salary changed to the veteran minimum.
- `capOverages(after: readonly Holding[], signings: ReadonlySet<string>, cap: number, skipTeam: string): Map<string, number>`. It returns, per team other than `skipTeam`, the amount by which its payroll minus its veteran-minimum signings exceeds the cap. Only teams over the cap appear.

**`seededUuidForTest.ts`**

- `seededUuidForTest` exports `reseed(seed: string)` and `v4(): string`. It is a 32-bit hash of the seed string feeding a small PRNG (mulberry32), formatted as an RFC 4122 v4 string.
- A test mocks `uuid` with `vi.mock('uuid', async () => ({ ...(await vi.importActual('uuid')), v4: () => seeded.v4() }))`.

**`requiredPositionsAfterDraft.test.ts`**

- The run seed is `process.env.CAREER_SEED`, or a random integer when it is unset. Career `n` calls `reseed(`${runSeed}:${n}`)` before `careerSeasonForTest`.
- The `before` snapshot keeps the team and salary of every player.
- The cap check uses `minimumSigningsAfterDraft` and `capOverages`, carrying the set across the career's years.
- The message wording stays `... is over the cap beyond its veteran-minimum newcomers`, so a failure still reads like the one in the issue.
- Every failure line starts with `seed <runSeed>`. On failure, the test also logs `replay: CAREER_SEED=<runSeed> yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts`.

**`capCarryOver.test.ts`**

1. Use the seeded `v4` with a fixed seed. Start one career, mark the season complete and run the offseason.
2. Before the first draft, raise each AI team's top salary so that its payroll equals the cap.
3. Complete draft 1, run the offseason, and complete draft 2.
4. Assert that at least one AI team entered draft 2 over the cap. This makes sure the scenario is real.
5. Assert that `capOverages` reports nothing after draft 2.

## Complexity Tracking

None.
