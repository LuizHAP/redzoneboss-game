# Research: `yarn ship`

Each decision names what was read in the code or in `gh`, so the build does not rediscover it.

## R1. Shell or TypeScript

- **Decision**: TypeScript, as a flow module with its outside calls injected (`gh`, `git`, the
  deploy, `ci:local`, the machine check, the clock) and a thin entry that wires the real ones. The
  deploy stays in `scripts/deployWebsite.sh`, called as a child process.
- **Rationale**:
  - The spec requires the flow to be tested without GitHub or Vercel and without real sleeping. The
    flow has five waits and branches (a 30-minute `local-ci` wait, a 10-minute Supabase wait, a
    machine wait, a head that moves, a main that moves). In bash, that means stubbing `gh`, `git`,
    `yarn` and `sleep` on `PATH` and driving fake time through them; no script under `scripts/` has
    a test today and the repository has no bats. In TypeScript the same cases are plain function
    calls with a fake clock, the pattern `packages/website/scripts/checkLiveSite/checkLiveSite.ts`
    already uses (injected `fetch` and `wait`).
  - The flow parses JSON from `gh` (`pr view --json`, status and check-run lists) and compares
    states and SHAs. TypeScript types make that safe; bash would lean on `jq`, which is not a
    dependency of the repository (`deployWebsite.sh` only uses `gh --jq`).
  - `tsx` is already a root devDependency (`dev`, `load:live`), so no new dependency.
- **Alternatives considered**:
  - A bash script beside `deployWebsite.sh` and `ciLocal.sh`: consistent with its siblings, but its
    flow cannot be tested the way FR-019 and FR-020 ask without a harness the repository does not
    have. Rejected.
  - Rewriting the deploy in TypeScript so ship and deploy share code: it would copy or move the
    guards, which FR-016 and FR-022 forbid. Rejected (see R7).
  - A Node script with no injection, tested by mocking `child_process`: ties the test to argv
    strings of every call and makes the 30-minute waits hard to fake. Rejected; the ports are small
    and name what the flow needs.

## R2. Where it lives, and why `yarn test` runs it

- **Decision**: `packages/tools/src/ship/`, with the entry `ship.ts`. The root `package.json` gets
  `"ship": "tsx packages/tools/src/ship/ship.ts"`, as `dev` and `load:live` call `tsx` on a file.
  The workspace's description in its `package.json` and in `CLAUDE.md` is widened from "database
  scripts" to repository tools.
- **Rationale**: `packages/tools` already holds the repository's scripts and their tests, and its
  `vitest.config.ts` includes `src/**/*.test.ts`. Root `yarn test` is `yarn workspaces foreach --all
--exclude redzone-boss run test`, so it runs the tools workspace's `vitest run`. `ciLocal.sh`
  runs `yarn workspace @endzone/tools run test` in its "Run Tests" loop, and `.husky/pre-push` runs
  `yarn test`. A test in `packages/tools/src/ship/` is therefore run by the three that matter, with
  no new config. `packages/tools/tsconfig.json` includes `src/**/*` (typecheck) and the root
  `lint` and `lint:arch` already cover `packages/tools/src`.
- **Alternatives considered**:
  - `scripts/ship/` at the root, next to `devServers/` and `liveGameLoad/`: no workspace owns it,
    so no `yarn test` would pick its tests up. Adding a root Vitest project would change what
    `yarn test` is (`--exclude redzone-boss` skips the root on purpose). Rejected.
  - `packages/website/scripts/ship/`, where `checkLiveSite/` is: the website's Vitest projects
    carry the site's setup, the command has nothing to do with the site, and it would pull the
    tooling into the site workspace. Rejected.
  - A new workspace `packages/ship`: a new package, a new tsconfig, a new line in every workspace
    loop of `ciLocal.sh`, for one command. Rejected.

## R3. Reading the pull request

- **Decision**: one call, `gh pr view <n> --json
number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit,title`,
  run from the repository root so `gh` resolves the repository (FR-003). `state` is `OPEN`,
  `CLOSED` or `MERGED`; `mergeCommit.oid` is set once merged.
- **Rationale**:
  - `mergeable` is `MERGEABLE`, `CONFLICTING` or `UNKNOWN`. `UNKNOWN` is GitHub still computing it
    after a push; the command re-reads up to 5 times, 3 seconds apart, then stops with "GitHub has
    not computed whether the pull request merges; run it again".
  - `mergeStateStatus` is read but not trusted for "behind": GitHub reports `BEHIND` only when
    branch protection requires an up-to-date branch, and this repository has none
    (`docs/DATABASE_MIGRATIONS.md`). It would say `CLEAN` for a branch that is behind.
- **Alternatives considered**: `gh api repos/{owner}/{repo}/pulls/<n>`: same data with different
  field names (`merged`, `mergeable_state`) and no `--json` projection; `gh pr view` is the
  documented surface for the fields the issue names.

## R4. "Behind main" and what it costs

- **Decision**: `gh api "repos/{owner}/{repo}/compare/<baseRefName>...<headSha>" --jq .behind_by`.
  When it is greater than 0 the command stops, before any `ci:local` run, with the reason and the
  fix from FR-007.
- **Rationale**: `deployWebsite.sh`'s `local_ci_green` accepts the head's `local-ci` only when
  `tree_of(head) == tree_of(merge commit)`. A squash of a head that is not up to date with main
  makes a commit whose files differ from the head's, so the deploy would be refused after a merge
  that cannot be undone. `behind_by == 0` is the condition under which the squash commit's tree
  equals the head's tree. Using the compare API needs no local clone of the head, and it is
  answered by the injected GitHub port, so the flow test reaches it.
- **Alternatives considered**:
  - `git merge-base --is-ancestor origin/main <head>`: needs the head fetched first and ties the
    check to the local clone. Rejected, kept as a fallback only if the compare API proves unusable
    in the quickstart.
  - `mergeStateStatus == BEHIND`: not reported without branch protection (R3). Rejected.
  - Comparing trees through `git/commits`, as the deploy does, before merging: impossible, the
    squash commit does not exist yet.
- **Residual race**: main can move between this check and the merge (someone else merges). The
  merge call carries `--match-head-commit`, which guards the head, not main. If main moves in
  that window the deploy refuses the merge commit and the report says "stopped at: deploy"; the
  owner updates nothing, since the merge is done, and runs `yarn deploy:website` after the newer
  commit has its own `local-ci`. This is a one-person repository; the window is seconds and the
  consequence is a refusal, not a bad publish. Recorded as a risk, not closed.

## R5. The `local-ci` of the head

- **Decision**: read `gh api repos/{owner}/{repo}/commits/<headSha>/status --jq '[.statuses[] |
select(.context == "local-ci")][0]'`, the same endpoint `deployWebsite.sh`'s `local_ci_state`
  uses, giving `state` and `description` (or nothing). The status is per commit, so a green one on
  an older commit of the branch is simply absent for the head (spec scenario 7).
- **Flow** (`resolveLocalCi`), a loop bounded by a 30-minute deadline on the injected clock, one
  read of the status per turn, one `ci:local` run per command:
  1. `success`: stop the loop, go on to the merge.
  2. `failure` or `error`: stop at "local-ci" with the state and description; no run.
  3. `pending`: wait 30 seconds and read again. Past the deadline, stop and say it stayed pending.
  4. none, and `ci:local` already ran in this command: stop (a `ci:local` that exits 0 without
     posting means the head was not on GitHub; say so).
  5. none, and a `ci:local` runs on this machine (R6): wait 30 seconds and read again, and the
     status is re-read before starting, because the other run may be for this very head. Past the
     deadline, stop and name the run that held the machine.
  6. none and the machine is free: say it takes about 10 to 15 minutes, run `yarn ci:local <head
sha>` once, then read again. Exit non-zero: stop at "local-ci" with the description `ci:local`
     posted (its trap posts `failure` with "Failed at: <step>"), falling back to the exit code.
  - Every turn also re-reads the pull request's head. If it differs from the one the command
    started with, stop before the merge ("the green local-ci was for an older head", FR-006c).
- **Polling**: 30 seconds for the `local-ci` and machine waits (a run takes 10 to 15 minutes, so 60
  to 120 reads at most, well inside GitHub's limits); 15 seconds for the Supabase wait, the rate of
  the CI job. All waits go through one injected `clock.wait(ms)` and `clock.now()`, so the tests
  run the 30-minute limit in no time.
- **Why the head is fetched by branch name**: `ciLocal.sh` posts its status only when `git branch
-r --contains <sha>` finds the commit on a remote-tracking branch, and `git fetch origin
pull/<n>/head` creates none (it only sets `FETCH_HEAD`). The spec's edge case names
  `pull/<n>/head`; that would leave `ci:local` printing "not on GitHub; no status posted" and the
  command stopping with no status after 10 minutes of work. The command runs `git fetch origin
<headRefName>` instead, which updates `origin/<headRefName>`, and checks it equals the head SHA
  (a different value means the head moved; stop). A pull request from a fork has no such branch in
  `origin`: refused before the merge ("yarn ship merges branches of this repository"), see R10.

## R6. Detecting a running `yarn ci:local`

- **Decision**: look at the process table: `pgrep -fl '^([^ ]*/)?bash scripts/ciLocal\.sh( |$)'`, anchored so `vim scripts/ciLocal.sh` or `tail -f` on it do not match (checked on a decoy script). The command line of a
  run is `bash scripts/ciLocal.sh <sha>`, so the output names the commit it runs, which the "held
  by" message prints. The adapter returns the first line, or nothing. It runs before the command
  starts its own, so the command's own child is never matched.
- **Rationale**: it is the one signal that disappears when the run ends, however it ends. It
  covers the whole run, including the seconds before the run's first status and the runs that touch
  no migration (no port in use, still heavy on CPU and disk).
- **Alternatives considered**:
  - The `.worktrees/ci-<sha8>` worktree (`git worktree list`): present for the run's lifetime, but a
    killed run (SIGKILL, power loss: the cleanup trap does not run) leaves it behind, so the
    command would wait the full 30 minutes for a ghost on every later run until the owner removes
    it by hand. Rejected as the signal; it stays out.
  - The port 56422: held only while `migrations_apply_from_zero` runs (the step is skipped when
    the pull request does not touch `supabase/`), so it misses most runs; and an unrelated process
    on that port would block ship for no `ci:local`. Rejected.
  - A lock file written by `ciLocal.sh`: changes `ciLocal.sh`, which FR-022 allows only when
    needed and with its own test; the process table makes it unnecessary.
- **Limits**: two `yarn ship` started in the same second can both see a free machine. Accepted for a
  one-owner tool; the second `ci:local` still fails or serializes on the fixed port rather than
  corrupting anything.

## R7. Calling the deploy without duplicating its guards

- **Decision**: spawn `yarn deploy:website` from the repository root, no flag, stdout and stderr
  teed to the terminal and kept. Exit 0: the last `Published <sha>: <url>` line gives the commit and
  the address; if the line is not found the report says the address is in the output above and the
  exit stays 0 (the script's exit status is what says it published). Non-zero: "stopped at: deploy"
  with the last lines of its output, which carry its own refusal text.
- **Rationale**: `deployWebsite.sh` already owns every guard: the Vercel link, `local_ci_green`
  and its tree comparison, `guard_checks` including the Supabase requirement, the pinned
  `vercel@60.1.3`, the clean `git archive` copy. Calling the script keeps those in one place, so
  they cannot drift apart from ship's copy. The script also fetches `origin/main` and publishes
  its newest commit, which is why ship checks (R8) that main is still the merge commit before it
  calls.
- **What ship does check by itself, and why it is not a copy**: (a) the Vercel link file exists, a
  mirror of the script's first refusal, so a merge is not followed by a refusal the command could
  see (FR-008); the script still checks it; (b) `behind_by` (R4), a prediction of the script's tree
  comparison; the script still decides. None of these replaces a guard: ship only stops earlier,
  never goes on where the script would stop.
- **Alternatives considered**: sourcing `deployWebsite.sh` functions: the script has no function
  library and runs its flow at top level (`set -e`, side effects on sourcing). Splitting it would
  change a script FR-022 keeps as it is. Rejected.

## R8. After the merge: reading the merge commit and the Supabase check

- **Decision**:
  - After `gh pr merge`, read `gh pr view <n> --json state,mergeCommit` until `mergeCommit.oid` is
    set (up to 5 reads, 3 seconds apart); it is the merge commit's SHA. On resume it comes from the
    first read (`state == MERGED`).
  - `git fetch origin main`, then wait for the check run named `Supabase Preview` on that SHA:
    `gh api "repos/{owner}/{repo}/commits/<sha>/check-runs?per_page=100" --jq '.check_runs[] |
select(.name == "Supabase Preview") | [.status, .conclusion // ""] | @tsv'`, polling every 15
    seconds up to 10 minutes. Not there yet: "waiting for Supabase Preview to appear". Not
    completed: "waiting for Supabase Preview (queued or in_progress)". Completed with `success`,
    `skipped` or `neutral`: go on. Any other conclusion: stop at "Supabase check". Deadline with no
    check: stop and point to `docs/DATABASE_MIGRATIONS.md`; deadline with the check not completed:
    stop, naming its status.
  - Then `git fetch origin main` again and compare `git rev-parse origin/main` with the merge
    commit; different: stop at "deploy" before the call, naming the newer commit (FR-015).
- **Rationale**: the same name, status and conclusion rules as `guard_checks`; the wait is ship's
  because the script does not wait outside CI. `mergeCommit` is the squash commit on main, the
  commit Supabase's integration reports on.
- **Alternatives considered**: reading `gh api repos/.../commits/main` for the SHA: racy if main
  moved. Rejected. Waiting on all check runs: the deploy's own guard already reads them all, and
  a foreign check would make ship wait for something the deploy accepts or refuses on its own.

## R9. The merge call

- **Decision**: `gh pr merge <n> --squash --match-head-commit <headSha>`, with no `--subject` and no
  `--body`, and without `--delete-branch`. The remote branch is deleted by a separate call afterwards.
- **Rationale**:
  - `--squash` makes `gh` non-interactive (it only prompts when no method flag is given) and,
    with no `--subject` or `--body`, sends GitHub no message, so GitHub's squash default applies
    (FR-009). The first real use confirms the commit's title on main (quickstart).
  - `--match-head-commit` makes GitHub refuse the merge if the head moved after the last read, so
    the head that was tested is the head that merges, and the check closes the last window of
    FR-006c.
  - `gh pr merge --delete-branch` also deletes the **local** branch and switches the current
    checkout to the base branch. The owner runs `yarn ship` in the main checkout while the pull
    request's branch is checked out in `.worktrees/<issue>`, so `gh` would fail to delete the local
    branch ("used by worktree") after the merge, and `/finish-issue` expects the local branch and
    worktree to still be there. Separate remote deletion has no such effect and a failure is a
    warning, as the owner asked: `gh api -X DELETE "repos/{owner}/{repo}/git/refs/heads/<headRefName>"`.
  - No `--admin` and no `--auto`: nothing here asks for them, and `--admin` would bypass the very
    rules the command is for.
- **Alternatives considered**: `gh api -X PUT repos/.../pulls/<n>/merge` with `merge_method=squash`:
  same effect, more fields to get right, and `gh pr merge` is the surface the spec names.

## R10. Refusals the spec does not list but the flow needs

These stop before the merge and are recorded in the plan so a reviewer can see each one is a stop,
never an action:

- The pull request is a draft (`isDraft`): GitHub refuses to merge it; stopping first gives a
  clearer message than the merge error.
- The pull request's base is not `main`: the deploy publishes `main` only, so a merge elsewhere
  would be followed by a publish of an unrelated commit.
- The pull request comes from a fork (`isCrossRepository`): its branch is not in `origin`, so
  `ci:local` could not post its status (R5). No fork pull requests exist in this repository.

## R11. Resume, and "already published"

- **Decision**: `state == MERGED` skips every pre-merge check except `gh` sign-in and the Vercel
  link, takes `mergeCommit.oid`, prints "already merged, continuing at the Supabase check", and
  goes to R8. `state == CLOSED` stops at "checks before the merge".
- **Rationale**: User Story 3 and SC-006. A second `yarn ship` after a stop never merges again
  because the merge call is only reached from `OPEN`.
- **"Unless main's newest commit already is the published one it can tell about"** (US3 scenario
  4): the command has no way to know what Vercel serves without a token and a call the deploy script
  does not make, and the deploy of an already published commit rebuilds the same files. The plan
  does not add one: the clause holds vacuously and a repeated publish is harmless. If the owner
  wants the skip, it is a new requirement (Vercel read access).
- A resumed run long after the merge finds `origin/main` newer than the merge commit and stops with
  the newer commit's SHA (R8); `yarn deploy:website` is then the tool.

## R12. Output, exit codes and interruption

- **Decision**: exit 0 only when the deploy exited 0; 1 for every stop; 2 for a usage error (the
  convention of `checkLiveSite`). Every stop and the success go through one report formatter
  (FR-017). Ctrl-C leaves a merged pull request merged; the next run resumes (R11). A killed
  `ci:local` posts `failure` through its own trap, and the next `yarn ship` stops on it.
- **Contract text**: `contracts/command.md`.

## R13. What is not built

- No `--dry-run`: the spec's edge cases exclude it ("nothing in it should pretend otherwise").
  `yarn deploy:website --dry-run` previews an upload. The quickstart gives read-only manual runs
  that stop before the merge instead.
- No change to `scripts/deployWebsite.sh` or `scripts/ciLocal.sh` (FR-022); the plan needs neither.
- No analytics (spec, Measurement).
- The live-site checks CI runs after a publish stay out (spec, Assumptions).

## Checked on this machine (T002, 2026-11-25)

Read-only, against a merged pull request (111) and this branch's head:

- `gh pr view 111 --json number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit` returns every field. On a merged pull request `mergeable` and `mergeStateStatus` are `UNKNOWN`, which the flow never reads because `MERGED` resumes first.
- `gh pr view 99999` fails with `GraphQL: Could not resolve to a PullRequest with the number of 99999.`; the adapter matches `could not resolve to a pull ?request`, case-insensitively.
- `gh api "repos/{owner}/{repo}/compare/main...<sha>" --jq .behind_by` returns an integer (`0`).
- The `commits/<sha>/status` call with the `local-ci` jq returns the whole status object (`avatar_url`, `context`, `created_at`, `description`, `state`, and more); the adapter reads `state` and `description` and ignores the rest.
- `pgrep -fl 'scripts/ciLocal\.sh'` exits 1 with no output while no `ci:local` runs. A running one was not available to read.
- The `Supabase Preview` check-run query prints `in_progress<TAB>` for a check with no conclusion, so the empty conclusion survives as a trailing tab that `gh`'s output trimming drops; the adapter defaults it to an empty string.
- `gh pr merge --help` still lists `--match-head-commit`.
- The branch deletion call encodes each path segment of the branch name and keeps the `/` between them (`lpansarini%2Fred-1` would not resolve under `git/refs/heads/`).
