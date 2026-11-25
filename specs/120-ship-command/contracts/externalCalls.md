# Contract: the outside calls

Everything `yarn ship` reads or changes outside its own process. Each row is one method of the
injected ports (`contracts/ports.md`) and is the only place its call is written, in
`packages/tools/src/ship/adapters/`. The adapter tests assert these argv exactly, so a change to a
flag (a `--merge`, an `--admin`, a lost `--squash`) fails a test.

All `gh` and `git` calls run with the repository root as the working directory. `{owner}/{repo}` is
left for `gh` to fill from that directory.

## GitHub (`gh`)

| Port method                    | Call                                                                                                                                                                        | Read or change | Notes                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------- |
| `assertSignedIn()`             | `gh auth status`                                                                                                                                                            | read           | non-zero exit means not signed in                                                                         |
| `readPullRequest(n)`           | `gh pr view <n> --json number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit`                                    | read           | "Could not resolve to a pull request" on stderr maps to `undefined` (not found); any other failure throws |
| `commitsBehindBase(base, sha)` | `gh api "repos/{owner}/{repo}/compare/<base>...<sha>" --jq .behind_by`                                                                                                      | read           | integer; anything else (empty, `null`, negative, fractional) throws                                       |
| `readLocalCi(sha)`             | `gh api "repos/{owner}/{repo}/commits/<sha>/status" --jq '[.statuses[] \| select(.context == "local-ci")][0] // empty'`                                                     | read           | the endpoint `deployWebsite.sh` uses; JSON `{state, description}` or empty                                |
| `mergeSquash(n, sha)`          | `gh pr merge <n> --squash --match-head-commit <sha>`                                                                                                                        | change         | no `--subject`, `--body`, `--delete-branch`, `--admin`, `--auto`, `--merge`, `--rebase`                   |
| `deleteRemoteBranch(branch)`   | `gh api -X DELETE "repos/{owner}/{repo}/git/refs/heads/<branch>"`                                                                                                           | change         | the branch name is URL-encoded                                                                            |
| `readSupabaseCheck(sha)`       | `gh api "repos/{owner}/{repo}/commits/<sha>/check-runs?per_page=100" --jq '.check_runs[] \| select(.name == "Supabase Preview") \| [.status, (.conclusion // "")] \| @tsv'` | read           | same name and fields as `guard_checks`; no line means not reported                                        |

`gh pr merge` failures return the stderr text as the error message, which the "merge" stop prints.

## git

| Port method           | Call                                | Notes                                                                                |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------ |
| `fetchBranch(branch)` | `git fetch origin <branch> --quiet` | updates `origin/<branch>`, which `ciLocal.sh`'s "is the commit on GitHub" test needs |
| `remoteBranchSha(b)`  | `git rev-parse origin/<branch>`     | must equal the head SHA, else the head moved                                         |
| `fetchMain()`         | `git fetch origin main --quiet`     | as `deployWebsite.sh` does                                                           |
| `mainSha()`           | `git rev-parse origin/main`         | compared with the merge commit before the deploy                                     |
| `headSha()`           | `git rev-parse HEAD`                | the checkout that runs the deploy must be at the merge commit                        |
| `currentBranch()`     | `git rev-parse --abbrev-ref HEAD`   | read only when the checkout is not at the merge commit; must be `main`               |
| `fastForwardToMain()` | `git merge --ff-only origin/main`   | the only write to the checkout; untracked or unrelated changes do not block it       |
| `changedFiles(a, b)`  | `git diff --name-only <a> <b>`      | after the fast-forward, to see whether the merge changed `yarn.lock`                 |

## Child processes

| Port method            | Call                                                   | Streams                               | Notes                                                                                                                                              |
| ---------------------- | ------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `findRunningCiLocal()` | `pgrep -fl '^([^ ]*/)?bash scripts/ciLocal\.sh( \|$)'` | captured                              | exit 1 (no match) maps to `undefined`; the first line that is a `bash scripts/ciLocal.sh` run is returned (an editor or `tail` on the file is not) |
| `runCiLocal(sha)`      | `yarn ci:local <sha>` in the repository root           | inherited (the owner watches the run) | returns the exit code; the reason comes from the posted status                                                                                     |
| `runDeploy()`          | `yarn deploy:website` in the repository root           | teed: shown live and captured         | no argument; its environment is the command's own                                                                                                  |

## File system

| Port method      | Check                                                 | Notes                                                         |
| ---------------- | ----------------------------------------------------- | ------------------------------------------------------------- |
| `vercelLinked()` | `<root>/packages/website/.vercel/project.json` exists | the same path `deployWebsite.sh` tests; a mirror, not a guard |

## What the command never calls

- `gh pr merge` with a method other than `--squash`, with `--admin`, or with `--delete-branch`.
- `gh pr close`, `gh pr ready`, `gh pr edit`, or any branch update.
- `git push`, `git checkout`, `git branch -d`, `git worktree` (that is `ci:local`'s own).
- Vercel directly: only through `deployWebsite.sh`.
- Anything in `scripts/deployWebsite.sh` or `scripts/ciLocal.sh` is unchanged.
