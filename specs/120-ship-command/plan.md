# Implementation Plan: `yarn ship` Merges the Pull Request and Publishes the Site

**Branch**: `lpansarini/red-120-ferramentas-yarn-ship-faz-o-merge-do-pr-e` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/120-ship-command/spec.md`

## Summary

`yarn ship <PR>` is one command from a pull request to the live site, in five steps: checks before
the merge, `local-ci`, merge, Supabase check, deploy. It is the repository's only merge gate (no
branch protection), so a head without a green `local-ci` is never merged.

- **Where and how**: a TypeScript flow in `packages/tools/src/ship/`, run by `tsx` from a root
  `ship` script. The flow takes its outside calls (`gh`, `git`, `yarn ci:local`, `yarn
deploy:website`, a process check, the clock) as injected ports, so its whole behaviour is tested
  with a fake GitHub and a fake clock, in the tools workspace that `yarn test`, `yarn ci:local` and
  the pre-push hook already run (research R1, R2).
- **Merge**: `gh pr merge <n> --squash --match-head-commit <head>`; the remote branch is deleted by
  a separate API call afterwards, so a failure is a warning and the local branch and worktree stay
  for `/finish-issue` (R9).
- **`local-ci`**: read from the head's commit status. `success` goes on, `failure` and `error` stop,
  `pending` is waited for, and none runs `yarn ci:local <head>` once, after checking by process that
  no other `ci:local` runs on the machine. 30-minute limit, 30-second polls (R5, R6).
- **After the merge**: wait up to 10 minutes (15-second polls) for the `Supabase Preview` check on
  the merge commit, confirm `origin/main` is still that commit, then run `yarn deploy:website`
  unchanged (R7, R8). Its refusals are reported, never bypassed.
- **Resume**: a merged pull request skips to the Supabase check; a second run never merges twice
  (R11).
- **Docs**: README Deployment, `CLAUDE.md` Workflow, `docs/DATABASE_MIGRATIONS.md` point to it.

`scripts/deployWebsite.sh` and `scripts/ciLocal.sh` are not changed. No screen, no event, no database
change.

## Technical Context

**Language/Version**: TypeScript 5 on Node 24 (`engines >=24.18.0`), run with `tsx` 4.21 (a root
devDependency, as `dev` and `load:live` use it); ES modules (`@endzone/tools` is `"type": "module"`).

**Primary Dependencies**: none new. `node:child_process`, `node:fs`, `node:url`; the `gh` CLI (2.x,
already assumed by `deployWebsite.sh` and `ciLocal.sh`), `git`, `yarn`, `pgrep`.

**Storage**: N/A. The command keeps no state between runs; GitHub is the state (a merged pull
request is how a run resumes).

**Testing**: Vitest 3 in `@endzone/tools` (`src/**/*.test.ts`, node environment), with a fake `ShipDeps`
(in-memory GitHub, machine and clock) for the flow and an injected `exec` for the adapters. No
network, no sleeping. Picked up by `yarn test`, by `ci:local`'s "Run Tests: @endzone/tools" and by
`.husky/pre-push`.

**Target Platform**: the owner's macOS terminal (`pgrep -fl` form), in the main checkout or a
worktree.

**Project Type**: CLI tool in the tools workspace of a Yarn monorepo.

**Performance Goals**: none beyond the waits themselves: a green run with a ready `local-ci` takes
the Supabase wait plus the deploy; a missing `local-ci` adds one `ci:local` (10 to 15 minutes).

**Constraints**:

- Every wait is bounded (30 minutes, or 10 minutes for Supabase) and goes through the injected clock.
- `deployWebsite.sh` and `ciLocal.sh` keep their behaviour (FR-016, FR-022); ship never copies,
  bypasses or loosens a guard.
- Files stay inside the style guide's limits (services 150 lines, tests 300) and carry no barrel and
  no `index`.
- GitHub reports no "behind" without branch protection, so the check uses the compare API (R4).

**Scale/Scope**: one maintainer, one pull request at a time, a few merges a week. About 14 small
source files and their tests.

## Constitution Check

_GATE: passed before Phase 0 research; re-checked after Phase 1 design._

| Principle                                          | Verdict | How the plan meets it                                                                                                                                                                                                                                                                     |
| -------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear                         | Pass    | Branch and `specs/120-ship-command/` come from RED-120; the spec's Original Issue copies the issue. Every task maps to an FR. Three stops the spec does not list (draft, base not `main`, fork) are recorded in research R10 as refusals, not actions.                                    |
| II. Tested rules (non-negotiable)                  | Pass    | Tests come first in every story. FR-019's cases are flow tests over a fake world; FR-020's revert check is a Polish task with a table (quickstart). The full `yarn test` runs before the commit.                                                                                          |
| III. Code organization                             | Pass    | camelCase folders and files named for one job, no `index.ts`, no barrels (the entry is `ship.ts`, named for the unit), types in `types.ts`, files within size limits. Comments only for a non-obvious why.                                                                                |
| IV. Server-authoritative, deterministic simulation | N/A     | Touches no game rule, simulation, client or field.                                                                                                                                                                                                                                        |
| V. Isolated environments and versioned data        | Pass    | Touches no database and no migration. It reads Supabase's check and waits for it before a publish, which supports "migrations reach the real project only through CI, on push to main". It reaches only GitHub and, through the deploy, Vercel; never the real Supabase from the machine. |
| VI. Measured features                              | Pass    | Spec's Measurement section says why there is nothing to measure (a maintainer tool outside the game and site). No catalog or dashboard change; `catalogCoverage.test.ts` is untouched.                                                                                                    |

Re-check after design: unchanged. The one new thing is a CLI in `packages/tools`, whose description
("scripts that set up, export and check the database") is widened in `package.json` and `CLAUDE.md`
(task T049); `lint:arch`'s rules (no cycles, no tools-to-site dependency) are met because the folder
imports nothing from other packages.

## Project Structure

### Documentation (this feature)

```text
specs/120-ship-command/
├── plan.md              # This file
├── research.md          # Decisions and alternatives (R1 to R13)
├── data-model.md        # The shapes the flow passes, run states, limits
├── quickstart.md        # Automated commands, the revert check, manual runs
├── contracts/
│   ├── command.md       # Arguments, exit codes, the five steps, every message
│   ├── externalCalls.md # Every gh, git and child-process call, exactly
│   └── ports.md         # ShipDeps, the interface the flow and the fakes share
├── checklists/
│   └── requirements.md  # Written by /speckit-specify
├── spec.md
└── tasks.md             # Written by /speckit-tasks
```

### Source Code (repository root)

```text
package.json                                  # + "ship": "tsx packages/tools/src/ship/ship.ts"
README.md                                     # Deployment section: yarn ship
CLAUDE.md                                     # Workflow, Common Commands, tools description
docs/DATABASE_MIGRATIONS.md                   # "Merge only on green" paragraph points to yarn ship
packages/tools/package.json                   # description widened (no new dependency)
packages/tools/src/ship/
├── ship.ts                                   # Entry: reads the argument, wires real deps, sets the exit code
├── types.ts                                  # PullRequest, LocalCiStatus, CheckRun, Stop, ShipReport, ShipDeps
├── limits.ts                                 # The waits and polls, as named constants
├── parsePullRequestNumber.ts                 # Argument to a positive integer, or undefined
├── runShip.ts                                # The five steps in order, resume, the report
├── checkBeforeMerge.ts                       # Step 1
├── resolveLocalCi.ts                         # Step 2: read, wait, run ci:local once, head moved
├── mergePullRequest.ts                       # Step 3: squash, merge commit, branch deletion warning
├── waitForSupabaseCheck.ts                   # Step 4
├── publishSite.ts                            # Step 5: main still the merge commit, then the deploy
├── formatShipReport.ts                       # The report text from a ShipReport
├── adapters/
│   ├── createShipDeps.ts                     # Wires the real ports
│   ├── ghClient.ts                           # gh calls and their parsing
│   ├── gitClient.ts                          # git calls
│   ├── findRunningCiLocal.ts                 # pgrep
│   ├── runDeployScript.ts                    # yarn deploy:website, teed, "Published" line
│   └── runCommand.ts                         # the one place child_process is used
├── testing/
│   └── fakeShipDeps.ts                       # In-memory GitHub, machine and clock; call log
└── *.test.ts                                 # One next to each file above, plus runShip*.test.ts flow tests
```

**Structure Decision**: one folder in the existing `@endzone/tools` workspace, flat for the five
steps (each file one step, within the 150-line service limit) with the real calls under `adapters/`.
The flow tests are `runShip*.test.ts`, split by story to stay under the 300-line test limit. Nothing
under `scripts/` changes, and no new workspace, package or config is needed (research R2).

## Complexity Tracking

No Constitution Check violation to justify.

The one deliberate cost is that the repository's two sibling scripts are bash and this command is
TypeScript. It is chosen so the flow is testable (R1), and it keeps calling `deployWebsite.sh` rather
than porting it, so no guard is duplicated (R7).
