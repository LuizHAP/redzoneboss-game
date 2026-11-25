# Tasks: `yarn ship` Merges the Pull Request and Publishes the Site

**Input**: Design documents from `specs/120-ship-command/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code; the Polish phase proves each test again by removing the behaviour it covers (quickstart,
revert check).

**Organization**: grouped by user story. The code is `packages/tools/src/ship/`; paths are written
in full. Tests run with `yarn workspace @endzone/tools run test src/ship`. Add no comment that
narrates a task or cites an FR (the owner's rule); a comment is only for a non-obvious why.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline and the outside facts the plan relies on, checked before code

- [x] T001 Install the worktree (`yarn install` in `.worktrees/red-120`) and run `yarn workspace @endzone/tools run test` for a green baseline; confirm `git diff origin/main -- scripts/deployWebsite.sh scripts/ciLocal.sh` is empty
- [x] T002 [P] Check the plan's outside facts on this machine, read-only, and note any difference in `specs/120-ship-command/research.md`: `gh pr view <merged PR> --json number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit` returns every field; `gh api "repos/{owner}/{repo}/compare/main...<sha>" --jq .behind_by` returns an integer; `pgrep -fl 'scripts/ciLocal\.sh'` prints `<pid> bash scripts/ciLocal.sh <sha>` while a `yarn ci:local` runs, and exits 1 with none; `gh pr merge --help` still lists `--match-head-commit`

---

## Phase 2: Foundational

**Purpose**: the shapes, the fakes and the report every story uses

**CRITICAL**: no story starts before this phase is done

- [x] T003 Define the types of `data-model.md` and the `ShipDeps` of `contracts/ports.md` (PullRequest, LocalCiStatus, CheckRun, RunningCiLocal, DeployResult, ShipStep, Stop, ShipReport, ShipDeps) in `packages/tools/src/ship/types.ts`
- [x] T004 [P] Define the waits and polls as named constants (`LOCAL_CI_WAIT_LIMIT_MS` 30 min, `LOCAL_CI_POLL_MS` 30 s, `SUPABASE_WAIT_LIMIT_MS` 10 min, `SUPABASE_POLL_MS` 15 s, `MERGEABLE_READS`, `MERGE_COMMIT_READS`) in `packages/tools/src/ship/limits.ts`
- [x] T005 Write the test of the fake first: it records calls in order, `clock.wait` advances `clock.now`, an unset method throws `unexpected call: <name>`, and a method read 10,000 times throws, in `packages/tools/src/ship/testing/fakeShipDeps.test.ts`
- [x] T006 Build the in-memory GitHub, machine and clock with a call log and scripted changes (status after N reads, head moving, main moving, a `runCiLocal` hook that posts a status) in `packages/tools/src/ship/testing/fakeShipDeps.ts`
- [x] T007 [P] Write the test of the report first: the `Shipped.` and `Stopped at: <step>` layouts of `contracts/command.md`, `not merged` before the merge, 7-character SHAs, warnings above the report, and the exit code (0 published, 1 stopped) in `packages/tools/src/ship/formatShipReport.test.ts`
- [x] T008 Implement the report text and `exitCodeOf(report)` in `packages/tools/src/ship/formatShipReport.ts` (depends on T003, T007)

**Checkpoint**: types, fake and report ready

---

## Phase 3: User Story 1 - One command from a green pull request to the live site (Priority: P1) MVP

**Goal**: with a green `local-ci`, `yarn ship 123` merges, waits for Supabase, publishes and reports.

**Independent Test**: `runShip` over the fake world with a green `local-ci`: the call log shows read,
merge, Supabase read, `origin/main` check, deploy in that order, once each, and the report's last
lines are the pull request, the merge commit, the published commit and the address.

### Tests for User Story 1 (write first, see them fail)

- [x] T009 [P] [US1] Flow test: green `local-ci` merges then waits then deploys once, in that order, and the report is `Shipped.` with exit 0; the Supabase check pending for three polls prints which check it waits for and deploys only after it passes; the deploy is never called before the check passed, in `packages/tools/src/ship/runShipPublish.test.ts`
- [x] T010 [P] [US1] Adapter test: `gh pr merge <n> --squash --match-head-commit <sha>` and nothing else (no `--merge`, `--rebase`, `--admin`, `--auto`, `--delete-branch`, `--subject`, `--body`); the `gh pr view` JSON parsed into a PullRequest; the status and check-run reads with the argv of `contracts/externalCalls.md`; the commands run from the repository root, in `packages/tools/src/ship/adapters/ghClient.test.ts`
- [x] T011 [P] [US1] Adapter test: `yarn deploy:website` with no argument, output teed and kept, the last `Published <sha>: <url>` line parsed, a missing line leaves `published` undefined, a non-zero exit returned, in `packages/tools/src/ship/adapters/runDeployScript.test.ts`
- [x] T012 [P] [US1] Adapter test: the git argv of `contracts/externalCalls.md` (`fetch origin main --quiet`, `rev-parse origin/main`) in `packages/tools/src/ship/adapters/gitClient.test.ts`
- [x] T013 [P] [US1] Step tests: after the merge the merge commit is read until set (up to the limit); the Supabase wait polls every 15 s on the fake clock and passes on `success`, `skipped` and `neutral`, in `packages/tools/src/ship/mergePullRequest.test.ts` and `packages/tools/src/ship/waitForSupabaseCheck.test.ts`

### Implementation for User Story 1

- [x] T014 [P] [US1] Implement the one place that spawns processes (`runCommand`: file, args, cwd, captured or inherited or teed output, exit code) in `packages/tools/src/ship/adapters/runCommand.ts`
- [x] T015 [US1] Implement the `gh` calls and their parsing in `packages/tools/src/ship/adapters/ghClient.ts` (depends on T014)
- [x] T016 [P] [US1] Implement the `git` calls in `packages/tools/src/ship/adapters/gitClient.ts` (depends on T014)
- [x] T017 [P] [US1] Implement `yarn deploy:website` with the live tee and the `Published` line parsing in `packages/tools/src/ship/adapters/runDeployScript.ts` (depends on T014)
- [x] T018 [US1] Wire the real ports, including `vercelLinked()` on `packages/website/.vercel/project.json` and the real clock, in `packages/tools/src/ship/adapters/createShipDeps.ts` (depends on T015, T016, T017)
- [x] T019 [P] [US1] Implement step 1 for an open, ready pull request (read it, return it) in `packages/tools/src/ship/checkBeforeMerge.ts`
- [x] T020 [P] [US1] Implement step 2 for the green case (read the head's `local-ci`, go on on `success`) in `packages/tools/src/ship/resolveLocalCi.ts`
- [x] T021 [P] [US1] Implement step 3: the squash call, the merge commit read with its bounded retries, in `packages/tools/src/ship/mergePullRequest.ts`
- [x] T022 [P] [US1] Implement step 4: the 15-second poll up to 10 minutes printing what it waits for, in `packages/tools/src/ship/waitForSupabaseCheck.ts`
- [x] T023 [P] [US1] Implement step 5: fetch main, compare with the merge commit, run the deploy, return the published commit and address, in `packages/tools/src/ship/publishSite.ts`
- [x] T024 [US1] Implement `runShip`: the steps in order, the step header lines, the report, in `packages/tools/src/ship/runShip.ts` (depends on T019 to T023)
- [x] T025 [US1] Implement the entry (`ship.ts`: argument to `runShip`, print the report, set `process.exitCode`, run only when it is the entry file as `checkLiveSite` does) in `packages/tools/src/ship/ship.ts`, and add `"ship": "tsx packages/tools/src/ship/ship.ts"` to `package.json` (depends on T018, T024)

**Checkpoint**: the green path works end to end on the fake world and `yarn ship` starts

---

## Phase 4: User Story 2 - Only a green `local-ci` reaches the merge (Priority: P1)

**Goal**: a red, pending or missing `local-ci` is never merged; a missing one is produced by one
`ci:local`, never two at once.

**Independent Test**: `runShip` over the fake world with each head state: the merge and `ci:local`
calls and the exit code are the ones of the table in `contracts/command.md`.

### Tests for User Story 2 (write first, see them fail)

- [x] T026 [P] [US2] Flow tests, one `it` per case, in `packages/tools/src/ship/runShipLocalCi.test.ts`: `failure` and `error` make no merge call and no `ci:local` call and name the state and description; `pending` is waited for, starts no `ci:local`, merges when it turns `success` and stops when it turns `failure`; `pending` past 30 minutes makes no merge call and says so; no status runs `ci:local` once then merges only when the status read after it is `success`; `ci:local` exit non-zero stops at `local-ci` with the posted description and does not run again; `ci:local` exit 0 with no status stops; a green status on an older commit counts as missing; the head moving during the wait or the run makes no merge call and names both SHAs; another `ci:local` running is waited for and no second one starts, the status is re-read before starting, and past the limit the stop names the running command line
- [x] T027 [P] [US2] Step tests for the loop's edges (poll interval, the deadline on the fake clock, `ci:local` run at most once per command, the head fetched by branch name before the run and `origin/<branch>` checked against the head SHA) in `packages/tools/src/ship/resolveLocalCi.test.ts`
- [x] T028 [P] [US2] Adapter test: `pgrep -fl 'scripts/ciLocal\.sh'` output to the first line, exit 1 to `undefined`, any other failure thrown; and `yarn ci:local <sha>` run from the root with inherited output, in `packages/tools/src/ship/adapters/findRunningCiLocal.test.ts`

### Implementation for User Story 2

- [x] T029 [P] [US2] Implement the process check in `packages/tools/src/ship/adapters/findRunningCiLocal.ts` (depends on T014)
- [x] T030 [US2] Add `findRunningCiLocal` and `runCiLocal` to the real ports in `packages/tools/src/ship/adapters/createShipDeps.ts` (depends on T029)
- [x] T031 [US2] Extend `resolveLocalCi` to the full loop of research R5: states, the 30-minute deadline and 30-second poll, the machine wait, one `ci:local`, the re-read, the head-moved stop, the messages of `contracts/command.md`, in `packages/tools/src/ship/resolveLocalCi.ts` (depends on T020, T026, T027)

**Checkpoint**: the merge gate holds in every state of the head; US1 still passes

---

## Phase 5: User Story 3 - A stopped run says where it stopped, and can be run again (Priority: P2)

**Goal**: failures after the merge report the step and the merge commit; a second run resumes
without a second merge.

**Independent Test**: fake Supabase check failed, then absent, then main moved, then a deploy
refusal: no deploy call in the first three; a second run on the merged pull request makes no merge
call and deploys.

### Tests for User Story 3 (write first, see them fail)

- [x] T032 [P] [US3] Flow tests in `packages/tools/src/ship/runShipStops.test.ts`: the Supabase check `failure` stops at `Supabase check` with the merge commit and the check's name, no deploy call, exit non-zero; the check never appearing in 10 minutes stops and points to `docs/DATABASE_MIGRATIONS.md`; reported but never completed stops naming its status; `origin/main` moved after the wait stops at `deploy` naming the newer commit, no deploy call; a deploy exiting non-zero stops at `deploy` with its last lines; an already merged pull request makes no merge call and goes to the Supabase wait and the deploy; the second run after a stop makes no merge call; a closed pull request stops before anything; a merge call failing stops at `merge` with `gh`'s message and runs nothing after
- [x] T033 [P] [US3] Step tests for the failed, absent and incomplete outcomes and their messages in `packages/tools/src/ship/waitForSupabaseCheck.test.ts` (extends T013) and for the deploy-refusal text in `packages/tools/src/ship/publishSite.test.ts`

### Implementation for User Story 3

- [x] T034 [US3] Add the failed-conclusion, never-appeared and not-completed stops to `packages/tools/src/ship/waitForSupabaseCheck.ts` (depends on T022, T033)
- [x] T035 [US3] Add the main-moved stop and the deploy-refusal stop with the last 10 lines of output to `packages/tools/src/ship/publishSite.ts` (depends on T023, T033)
- [x] T036 [US3] Add the resume path (`MERGED` skips to step 4 with the merge commit, no merge call), the closed stop in `packages/tools/src/ship/checkBeforeMerge.ts`, and the merge-failure stop in `packages/tools/src/ship/mergePullRequest.ts`; route them through `packages/tools/src/ship/runShip.ts` (depends on T019, T021, T024, T032)

**Checkpoint**: every post-merge failure stops with its step and can be run again

---

## Phase 6: User Story 4 - Problems that would only show after the merge stop before it (Priority: P2)

**Goal**: a refusal the command could see is raised before the merge, with the reason.

**Independent Test**: for each refusal, the fake world makes no `mergeSquash` call and the stop names
`checks before the merge`.

### Tests for User Story 4 (write first, see them fail)

- [x] T037 [P] [US4] Test the argument parser: `123` accepted; empty, `abc`, `0`, `-1`, `1.5`, `12a`, `#123`, ` 5` rejected, in `packages/tools/src/ship/parsePullRequestNumber.test.ts`
- [x] T038 [P] [US4] Flow tests in `packages/tools/src/ship/runShipBeforeMerge.test.ts`: missing Vercel link; `gh` not signed in; a number that does not exist; conflicts; a draft; a base other than `main`; a fork; `mergeable` unknown for every read (stops) and unknown then known (goes on); a head behind main (`behind_by` > 0) makes no merge call and no `ci:local` call; every case prints the reason and the next action of `contracts/command.md`
- [x] T039 [P] [US4] Step tests: the check order of `contracts/command.md` (sign-in and link first, the merged pull request runs only those two), in `packages/tools/src/ship/checkBeforeMerge.test.ts`
- [x] T040 [P] [US4] Test the entry: no argument and a bad argument print the usage line to stderr, exit 2, and call nothing from the ports, in `packages/tools/src/ship/ship.test.ts`

### Implementation for User Story 4

- [x] T041 [P] [US4] Implement the parser in `packages/tools/src/ship/parsePullRequestNumber.ts`
- [x] T042 [US4] Complete step 1: sign-in, link, existence, state, draft, base, fork, conflicts, mergeable-unknown retries, the behind check, in `packages/tools/src/ship/checkBeforeMerge.ts` (depends on T036, T038, T039)
- [x] T043 [US4] Make the entry print the usage line and exit 2 before wiring anything, in `packages/tools/src/ship/ship.ts` (depends on T025, T040, T041)

**Checkpoint**: nothing that could be seen beforehand is left for after the merge

---

## Phase 7: User Story 5 - The branch is cleaned up like GitHub's button does (Priority: P3)

**Goal**: the pull request's remote branch is deleted after the merge; a failure only warns.

**Independent Test**: the fake world records `deleteRemoteBranch` after `mergeSquash`; with the
deletion rejecting, the run still publishes and the report carries the warning.

### Tests for User Story 5 (write first, see them fail)

- [x] T044 [P] [US5] Flow tests in `packages/tools/src/ship/runShipBranch.test.ts`: the remote branch is deleted after the merge and before the deploy; a rejected deletion adds `Warning: could not delete the remote branch <name>: <message>` and the run still deploys and exits 0; a resumed run (already merged) does not delete again
- [x] T045 [P] [US5] Adapter test: `gh api -X DELETE "repos/{owner}/{repo}/git/refs/heads/<branch>"` with the name URL-encoded, in `packages/tools/src/ship/adapters/ghClient.test.ts` (extends T010)

### Implementation for User Story 5

- [x] T046 [US5] Add `deleteRemoteBranch` to `packages/tools/src/ship/adapters/ghClient.ts` and the warning path to `packages/tools/src/ship/mergePullRequest.ts` (depends on T015, T021, T044, T045)

**Checkpoint**: all five stories work

---

## Phase 8: Polish and Cross-Cutting

**Purpose**: docs, the revert check, the full suites, the real run

- [x] T047 [P] Update the README's Deployment section: `yarn ship <PR>` is how a pull request is merged and published, with the five steps in one paragraph; `yarn deploy:website` stays for a publish without a merge, in `README.md`
- [x] T048 [P] Update `CLAUDE.md`'s Workflow section (the owner runs `yarn ship <PR>` after `yarn ci:local` or alone, which runs it when `local-ci` is missing; `yarn deploy:website` stays for a publish without a merge) and Common Commands (`yarn ship <PR>`), in `CLAUDE.md`
- [x] T049 [P] Widen the tools workspace's description to the repository's tools (a ship command beside the database scripts) in `CLAUDE.md`'s Monorepo Structure and in `packages/tools/package.json`
- [x] T050 [P] Make the "Merge only on green" paragraph point to `yarn ship`, in `docs/DATABASE_MIGRATIONS.md`
- [x] T051 Measurement (constitution VI): confirm nothing under `packages/website/lib/analytics/` changed (the spec's Measurement section gives the reason) and no `/sync-dashboards` is needed
- [x] T052 Prove each test: run the revert check table of `specs/120-ship-command/quickstart.md` (remove the behaviour, see the named test fail, restore, see it pass) and record the failing test names in the pull request description
- [x] T053 Confirm `git diff origin/main -- scripts/deployWebsite.sh scripts/ciLocal.sh` is still empty and that no file under `packages/tools/src/ship/` is over its size limit (services 150, tests 300) and none is named `index`
- [x] T054 Run the full suites at the tip: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`
- [x] T055 Run `npx prettier --write specs/120-ship-command` and `yarn prettier --check .`
- [ ] T056 After the pull request is pushed, run `yarn ci:local` on its head (CLAUDE.md, Workflow) and read the `local-ci` status
- [ ] T057 Run the read-only manual checks of `specs/120-ship-command/quickstart.md` section 2 (usage, not found, closed, missing link from the worktree, merged pull request that stops before the deploy, and the throwaway cases behind main and red `local-ci`) and open the pull requests involved in the Orca browser to compare each stop with the page
- [ ] T058 Real use (owner, SC-007): `yarn ship <PR>` on the first pull request after this one merges, then quickstart section 3 in the Orca browser (merged on GitHub, branch deleted, `Supabase Preview` green, the report's commit equals `origin/main`, the address and redzoneboss.com answer 200)
- [x] T059 [US2] Review fixes: re-read the pull request and repeat the checks right before the merge (`recheckBeforeMerge` in `packages/tools/src/ship/checkBeforeMerge.ts`, tests in `runShipRecheck.test.ts`); catch every step's thrown error in `runShip.ts` and return a stop with the step and the merge state (`runShipErrors.test.ts`, `ship.test.ts`); require an integer `behind_by` in `adapters/ghClient.ts`; the merge wording (`runShipMergeWording.test.ts`, `mergePullRequest.test.ts`); anchor the `ci:local` process match in `adapters/findRunningCiLocal.ts`

---

## Dependencies and Execution Order

- **Setup** has no dependency. **Foundational** needs Setup and blocks every story.
- **US1** needs Foundational. **US2** needs US1's `resolveLocalCi.ts`, `createShipDeps.ts` and `runShip.ts` (T020, T018, T024), because it extends them. **US3** needs US1 (T019, T021, T022, T023, T024). **US4** needs US3's T036 (the same `checkBeforeMerge.ts`) and US1's `ship.ts`. **US5** needs US1's `ghClient.ts` and `mergePullRequest.ts`.
- Within a story: tests first and failing, then the adapters, then the steps, then `runShip`.
- US2 and US3 touch different files except `createShipDeps.ts` (US2) and `runShip.ts` (US3); do them one after the other, or merge those two files' edits by hand.
- **Polish** needs every story.

### Parallel opportunities

- T004, T007 with T003; the adapter tests T010 to T012 together; the adapters T016 and T017 after T014; the steps T019 to T023 together once the types exist; T028 and T029 beside the US2 flow tests; the docs tasks T047 to T050 together.

## Implementation Strategy

1. Setup and Foundational, then US1: the green path alone is a usable `yarn ship` for a pull request
   whose `local-ci` the owner has already run. Stop and run T009 to T013 green.
2. US2 next: without it the command is not safe to use, since it would merge any state of `local-ci`.
   Do not use `yarn ship` on a real pull request before US2 and US4 are in.
3. US3, US4, US5 in priority order, then Polish.
4. The first real use is T058, after the merge of this pull request; the pull request itself is
   merged by hand, as `yarn ship` does not exist before it.

## Notes

- Every hunk maps to an FR: the source and tests to FR-001 to FR-020, the docs to FR-021, T053 to FR-022.
- Do not commit tooling or local files. Do not touch `scripts/deployWebsite.sh` or `scripts/ciLocal.sh`.
- The three refusals the spec does not list (draft, base not `main`, fork) are in T038; if the owner
  rules any of them out, drop its case there and in `checkBeforeMerge.ts`.
