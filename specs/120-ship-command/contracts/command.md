# Contract: the `yarn ship` command

## Invocation

```text
yarn ship <pull request number>
```

- Root `package.json`: `"ship": "tsx packages/tools/src/ship/ship.ts"`.
- Runs from any checkout of the repository (main checkout or a worktree). The repository root is
  `git rev-parse --show-toplevel`; `gh` resolves the repository from it (`{owner}/{repo}`), so no
  repository name is written anywhere.
- One argument, a positive integer without sign or spaces (`123`, not `#123`, `0`, `12a`, `1.5`).
  No flags and no environment variable.

## Exit codes

| Code | Meaning                                                               |
| ---- | --------------------------------------------------------------------- |
| 0    | The site was published (`yarn deploy:website` exited 0)               |
| 1    | The run stopped at one of the five steps (including before the merge) |
| 2    | Usage error: nothing was read, nothing was called                     |

## Usage error (exit 2)

Printed to stderr, nothing else runs:

```text
Usage: yarn ship <pull request number>
  Merges the pull request (squash) and publishes the site. Example: yarn ship 123
```

## The five steps

The command prints a header line per step it enters, so the owner sees where a long wait is:

```text
== 1/5 checks before the merge
== 2/5 local-ci
== 3/5 merge
== 4/5 Supabase check
== 5/5 deploy
```

A pull request that is already merged prints `Pull request 123 is already merged (abc1234);
continuing at the Supabase check.` and enters step 4 directly.

### 1. checks before the merge

Reads, in this order; the first failure stops the run. None of them changes anything.

| Check                              | Stop message ("Why"), then "Next"                                                                                                                                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gh` signed in (`gh auth status`)  | `gh is not signed in.` / `Run "gh auth login", then yarn ship 123 again.`                                                                                                                                               |
| Vercel link file exists            | `The site's Vercel project is not linked on this machine.` / the two lines of `deployWebsite.sh`: `cd packages/website && yarn dlx vercel@60.1.3 login && yarn dlx vercel@60.1.3 link` (the main checkout has the link) |
| Pull request exists                | `Pull request 123 was not found in this repository.` / `Check the number.`                                                                                                                                              |
| State `CLOSED`                     | `Pull request 123 is closed and was not merged.` / `Reopen it, or open a new one.`                                                                                                                                      |
| State `MERGED`                     | not a stop: the run resumes at step 4                                                                                                                                                                                   |
| Not a draft                        | `Pull request 123 is a draft.` / `Mark it ready for review.`                                                                                                                                                            |
| Base is `main`                     | `Pull request 123 targets <base>, not main.` / `yarn ship publishes main; retarget the pull request.`                                                                                                                   |
| Not from a fork                    | `Pull request 123 comes from a fork.` / `yarn ship merges branches of this repository only.`                                                                                                                            |
| No conflicts (`mergeable`)         | `Pull request 123 has conflicts with main.` / `Update the branch, resolve them, and run yarn ci:local again.`                                                                                                           |
| Mergeability known                 | `GitHub has not yet worked out whether 123 merges.` / `Run yarn ship 123 again in a minute.`                                                                                                                            |
| Not behind main (`behind_by == 0`) | `The head abc1234 is N commits behind main. A squash would give main files that differ from the head's, so yarn deploy:website would not accept its local-ci.` / `Update the branch and run yarn ci:local again.`       |

When the pull request is `MERGED` only the first two checks run.

### 2. local-ci

Prints `local-ci on abc1234: <state>` each time the state changes.

| Situation                                   | Output                                                                                                                                                                            | Result                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `success` on the head                       | `local-ci on abc1234 is green.`                                                                                                                                                   | continue              |
| `failure` or `error`                        | Why: `local-ci on abc1234 is failure: Failed at: Run Tests: @endzone/league.` Next: `Fix the branch, then run yarn ci:local abc1234 or yarn ship 123 again.`                      | stop, no `ci:local`   |
| `pending`                                   | `Waiting for local-ci on abc1234 (pending; a run takes 10 to 15 minutes).` every poll                                                                                             | wait                  |
| `pending` after 30 minutes                  | Why: `local-ci on abc1234 was still pending after 30 minutes.` Next: `Check the run that posted it, then yarn ship 123 again.`                                                    | stop                  |
| none, another `ci:local` on this machine    | `Waiting for the yarn ci:local running on this machine: <command line>.` every poll                                                                                               | wait                  |
| none, machine busy after 30 minutes         | Why: `yarn ci:local stayed busy for 30 minutes: <command line>.` Next: `Wait for it to end, then yarn ship 123 again.`                                                            | stop                  |
| none, machine free                          | `No local-ci on abc1234. Running yarn ci:local abc1234; it takes about 10 to 15 minutes.`                                                                                         | `ci:local` runs, once |
| `ci:local` exits 0, status now `success`    | `local-ci on abc1234 is green.`                                                                                                                                                   | continue              |
| `ci:local` exits non-zero                   | Why: `yarn ci:local abc1234 failed: <description it posted, or its exit code>.` Next: `Fix the failure, then run yarn ship 123 again. ci:local is not run again by this command.` | stop                  |
| `ci:local` exits 0, status not `success`    | Why: `yarn ci:local ended but local-ci on abc1234 is <state or none>.` Next: `Check that the branch is on GitHub, then yarn ship 123 again.`                                      | stop                  |
| Head SHA changed during the wait or the run | Why: `The head moved from abc1234 to def5678 while waiting; the green local-ci is for the older head.` Next: `Run yarn ship 123 again.`                                           | stop                  |

### 3. merge

Calls `gh pr merge 123 --squash --match-head-commit <head sha>`. Prints `Merged pull request 123
as abc1234.` and, when the branch deletion fails, `Warning: could not delete the remote branch
<name>: <gh message>.` (the run goes on).

Immediately before the call, step 3 reads the pull request again and repeats the state, draft, base,
fork, conflict and behind checks of step 1 (same messages), and checks that the head is still the one
`local-ci` was read for. A pull request merged elsewhere meanwhile stops with `Pull request 123 was
merged while waiting.` / `Run yarn ship 123 again; it resumes at the Supabase check.` The step is
"checks before the merge" and no merge call is made.

On a `gh` error: Why `gh could not merge pull request 123: <gh message>.` Next `The merge call failed.
Run yarn ship 123 again: it checks the pull request's state and resumes or retries safely.` The step
is "merge" and `Merge commit` reads `not confirmed`.

If the merge call succeeded but GitHub gave no merge commit within 5 reads: Why `Pull request 123 was
merged, but GitHub did not report its merge commit.` Next `Run yarn ship 123 again; it resumes at the
Supabase check.` `Merge commit` reads `merged (commit not read)`.

An unexpected error from any outside call stops at the step it happened in: Why `Unexpected error:
<message>.` Next, before the merge call, `The merge call was not made. Fix the cause and run yarn ship
123 again.`; at the merge step `The merge call may have gone through. Run yarn ship 123 again: it
checks the pull request's state and resumes or retries safely.`; after the merge `Pull request 123 is
already merged (abc1234). Run yarn ship 123 again; it resumes at the Supabase check.`

### 4. Supabase check

Prints `Waiting for the Supabase Preview check on abc1234 (<not reported yet | queued | in_progress>)`
every 15 seconds, up to 10 minutes.

| Situation                                | Output                                                                                                                                                                  | Result   |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `success`, `skipped` or `neutral`        | `Supabase Preview passed on abc1234.`                                                                                                                                   | continue |
| Any other conclusion                     | Why: `Supabase Preview on abc1234 finished as <conclusion>.` Next: `The migrations did not apply. See docs/DATABASE_MIGRATIONS.md, fix main, then yarn ship 123 again.` | stop     |
| Never appeared in 10 minutes             | Why: `Supabase Preview has not reported on abc1234 after 10 minutes.` Next: `Check the GitHub integration (docs/DATABASE_MIGRATIONS.md), then yarn ship 123 again.`     | stop     |
| Reported but not completed in 10 minutes | Why: `Supabase Preview on abc1234 was still <status> after 10 minutes.` Next: same                                                                                      | stop     |

The step is "Supabase check" for all four. No deploy runs after a stop.

### 5. deploy

First, `git fetch origin main`; if `origin/main` is not the merge commit: Why `main moved: origin/main
is def5678, not the merge commit abc1234.` Next `That commit has its own Supabase and local-ci state;
read it, then run yarn deploy:website.` (step "deploy", no deploy call).

Then the checkout that runs the deploy must be at the merge commit, because `yarn deploy:website` and
`yarn release` run from its working tree (the deploy uploads a clean copy of `origin/main`, but the
script and tools that run are the checkout's). If `HEAD` is the merge commit, nothing changes.
Otherwise, on branch `main` it runs `git merge --ff-only origin/main`; every stop below is step
"deploy", with no deploy call, and Next ends `then yarn ship 123 again (the merge is done and is not
repeated).`:

- Not on `main`: Why `The checkout is on <branch>, not main, so it does not hold the merged deploy
scripts.` Next `Switch to main and update it (git switch main && git pull --ff-only), ...`
- The fast-forward fails (a conflicting local change, local commits): Why `The checkout is behind
origin/main and could not be fast-forwarded: <git's message>` Next `Update the main checkout (git
pull --ff-only), ...`
- The merge changed `yarn.lock`: Why `The checkout is now at the merge commit, and the merge changed
yarn.lock.` Next `Run yarn install, ...`

Then it runs `yarn deploy:website` with no flag and shows its output live. Exit non-zero: Why `yarn
deploy:website stopped:` followed by the last 10 lines of its output (its own refusal text). Next
`Fix what it says, then yarn ship 123 again (the merge is done and is not repeated).`

## The report

Always printed last, on success and on every stop, after a blank line (FR-017):

```text
Shipped.
  Pull request  #123
  Merge commit  abc1234
  Published     abc1234
  Deploy        https://redzone-xxxx.vercel.app
```

```text
Stopped at: Supabase check
  Pull request  #123
  Merge commit  abc1234
  Why           Supabase Preview on abc1234 finished as failure.
  Next          The migrations did not apply. See docs/DATABASE_MIGRATIONS.md, ...
```

- `Merge commit` is `not merged` for every stop before step 3, `not confirmed` or `merged (commit not read)` for the two stops at step 3 above.
- `Published` and `Deploy` come from the deploy's last `Published <sha>: <url>` line. If the line is
  missing but the script exited 0, `Deploy` reads `see the output above` and the exit code stays 0.
- Warnings (a failed branch deletion) appear as `Warning:` lines above the report.
- Short SHAs are the first 7 characters, the form the deploy script prints.

## Interruption

Ctrl-C at any point leaves GitHub as it is: before step 3 nothing was merged; after it the pull
request stays merged and `yarn ship 123` resumes at step 4. A `ci:local` killed with the command posts
`failure` through its own trap, so the next run stops on it until the owner runs `yarn ci:local

<head short SHA>`.
