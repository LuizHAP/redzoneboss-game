# Quickstart: `yarn ship`

Run from `.worktrees/red-120` after `yarn install` (a new worktree has none). The command has no
screen; the browser steps check its results on GitHub and on the live site.

## 1. Automated

```bash
# The command's tests (flow, steps, adapters): no network, no sleeping
yarn workspace @endzone/tools run test src/ship

# The whole tools workspace, as ci:local runs it
yarn workspace @endzone/tools run test

# Before the commit (constitution II and the quality gates)
yarn test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

Expect the `src/ship` run to finish in a few seconds: a test that reaches the 30-minute limit does it
on the fake clock. Any test that takes real seconds is waiting for real.

The scripts are untouched. This must print nothing:

```bash
git diff origin/main -- scripts/deployWebsite.sh scripts/ciLocal.sh
```

### Revert check (FR-020, constitution II)

Each row: remove or break the behaviour in the source, run `yarn workspace @endzone/tools run test
src/ship`, see the named test fail, restore. Record the failing test names in the pull request.

| Behaviour removed                                                     | Test that must fail (file: case)                                                                                              |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `resolveLocalCi` stops reading the state (always goes on to merge)    | `runShipLocalCi`: failure makes no merge call; pending past the limit makes no merge call; `ci:local` red makes no merge call |
| `failure` or `error` no longer stops before `runCiLocal`              | `runShipLocalCi`: failure starts no `ci:local`                                                                                |
| The `pending` branch starts `runCiLocal`                              | `runShipLocalCi`: pending is waited for and starts no `ci:local`                                                              |
| `findRunningCiLocal` not consulted before `runCiLocal`                | `runShipLocalCi`: a running `ci:local` is waited for, a second is never started                                               |
| `ci:local` run a second time after a failure                          | `runShipLocalCi`: a failed `ci:local` is not run again                                                                        |
| Head compared with the one read at the start removed                  | `runShipLocalCi`: a head that moved makes no merge call                                                                       |
| Status read from the pull request instead of re-read after `ci:local` | `runShipLocalCi`: merge only when the status read after the run is success                                                    |
| "Behind" check removed                                                | `runShipBeforeMerge`: behind makes no merge and no `ci:local` call                                                            |
| Vercel link check removed                                             | `runShipBeforeMerge`: missing link makes no merge call                                                                        |
| `CONFLICTING`, draft, base, fork checks removed                       | `runShipBeforeMerge`: one case each                                                                                           |
| `MERGED` still reaches `mergeSquash`                                  | `runShipStops`: already merged is not merged again; second run after a stop                                                   |
| Supabase conclusion not checked                                       | `runShipStops`: failed check makes no deploy call                                                                             |
| Supabase wait limit removed (never appeared)                          | `runShipStops`: absent check makes no deploy call                                                                             |
| Supabase wait skipped                                                 | `runShipPublish`: deploy only after the check passed                                                                          |
| `origin/main == merge commit` check removed                           | `runShipStops`: moved main makes no deploy call                                                                               |
| `--squash` or `--match-head-commit` dropped from the merge call       | `ghClient`: merge argv                                                                                                        |
| Branch deletion failure throws instead of warning                     | `runShipBranch`: a failed deletion warns and publishes                                                                        |
| Exit code mapping                                                     | `formatShipReport` and `ship`: 0 only on published, 1 on every stop, 2 on usage                                               |

## 2. Manual, read-only: nothing is merged or published

These runs stop before the merge, or before the deploy. Run them from the main checkout unless the
row says otherwise. Open the pull request pages in the Orca browser to compare with the output.

1. **Usage.** `yarn ship` and `yarn ship abc` print the usage line, exit 2 (`echo $?`), and touch
   nothing.
2. **Not found.** `yarn ship 999999` stops at "checks before the merge": "was not found".
3. **Closed.** Pick a pull request closed without a merge (`gh pr list --state closed --search
"is:unmerged"`): stops with "is closed and was not merged".
4. **Vercel link missing.** In `.worktrees/red-120`, where `packages/website/.vercel/project.json` does
   not exist (check with `ls`), run `yarn ship <an open pull request>`. It stops at "checks before the
   merge" with the two link lines. Never run this where the link exists and the pull request is open
   and green: that merges it.
5. **Resume on a merged pull request, stopped before the deploy.** Pick a merged pull request that is
   not main's newest (`gh pr list --state merged --limit 5`, and compare its merge commit with
   `git log origin/main -1`), for example the one before the newest. `yarn ship <n>` prints "already
   merged", finds the `Supabase Preview` check green at once, and stops at "deploy" with "main moved:
   origin/main is ..., not the merge commit". No `yarn deploy:website` runs. Check in the output that
   no merge line appears.
6. **Behind main** (needs a throwaway pull request, which the owner opens and closes): in a
   scratch worktree, `git worktree add .worktrees/throwaway-ship -b throwaway-ship origin/main~2`,
   then there `git commit --allow-empty -m throwaway && git push -u origin throwaway-ship` and
   `gh pr create --title throwaway --body x --base main --head throwaway-ship`. `yarn ship <its
number>` stops at "checks before the merge" with "2 commits behind main", and runs no `ci:local`
   (no `.worktrees/ci-*` appears). Afterwards `gh pr close <n> --delete-branch` and remove the
   scratch worktree.
7. **Red `local-ci`** (same throwaway, updated with main so it is not behind): post a red status,
   `gh api -X POST repos/{owner}/{repo}/statuses/<head sha> -f state=failure -f context=local-ci -f
description="Failed at: Run Tests: @endzone/league"`. `yarn ship <n>` stops at "local-ci" with that
   description and merges nothing. Then post `pending`: it prints "Waiting for local-ci" and, after
   a few polls, press Ctrl-C (the real wait is 30 minutes); nothing was merged.
8. **Machine busy** (optional): start `yarn ci:local` on any commit in another terminal, then `yarn
ship <throwaway n>` with no `local-ci` on its head: it prints "Waiting for the yarn ci:local running
   on this machine" with the other run's command line and starts nothing. Ctrl-C both.

## 3. Manual, the real use (SC-007)

On the owner's next pull request that is ready, from the main checkout (it has the Vercel link):

```bash
yarn ship <PR number>
```

Expect, for a pull request with no `local-ci` yet: the 10 to 15 minute `ci:local`, the merge, the
Supabase wait, the deploy, then the report. In the Orca browser:

1. Open the pull request: it shows **Merged**, the squash commit on `main`, and the branch **deleted**
   (the "Delete branch" button is gone or the branch is not listed). Check the squash commit's title
   and body are GitHub's default (`<title> (#<n>)`), which the command does not set.
2. Open the merge commit's page: its checks list `Supabase Preview` green, and the status panel lists
   `local-ci` on the head.
3. Run `git fetch origin main && git rev-parse --short origin/main`: it matches the report's
   `Published` short SHA.
4. Open the report's `Deploy` address, and `https://redzoneboss.com`: both answer 200 (the
   Vercel dashboard's latest production deployment shows the same commit).
5. In the main checkout, `git worktree list` still shows `.worktrees/<issue>` and its local branch:
   the command did not touch them (`/finish-issue` removes them).

Then the resume check on the same pull request: `yarn ship <PR number>` again prints "already
merged" and, since `origin/main` is still the merge commit, would publish it again. Only run it to
see the resume, knowing it republishes the same commit.

If a stop occurs, the report names the step. For "Supabase check" or "deploy", fix the cause and run
`yarn ship <PR number>` again: it must not merge a second time.

## 4. Not covered here

- `--dry-run`: not part of the issue; `yarn deploy:website --dry-run` previews an upload.
- The live-site checks CI runs after a publish.
