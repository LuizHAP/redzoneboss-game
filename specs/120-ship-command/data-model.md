# Data Model: `yarn ship`

The command stores nothing: no file, no database row, no GitHub state of its own beyond the merge it
makes and the branch it deletes. The model is the shapes the flow passes between its steps. They
live in `packages/tools/src/ship/types.ts`.

## Entities

### PullRequest (read from `gh pr view`)

| Field            | Type                                        | Source              | Use                                                  |
| ---------------- | ------------------------------------------- | ------------------- | ---------------------------------------------------- |
| `number`         | number                                      | argument            | report, merge call                                   |
| `state`          | `'OPEN' \| 'CLOSED' \| 'MERGED'`            | `state`             | resume (`MERGED`), stop (`CLOSED`)                   |
| `isDraft`        | boolean                                     | `isDraft`           | stop                                                 |
| `mergeable`      | `'MERGEABLE' \| 'CONFLICTING' \| 'UNKNOWN'` | `mergeable`         | stop on `CONFLICTING`, re-read on `UNKNOWN`          |
| `headSha`        | string (40 hex)                             | `headRefOid`        | `local-ci` read, behind check, `--match-head-commit` |
| `headBranch`     | string                                      | `headRefName`       | fetch of the head, remote branch deletion            |
| `baseBranch`     | string                                      | `baseRefName`       | must be `main`; compare base                         |
| `isFork`         | boolean                                     | `isCrossRepository` | stop                                                 |
| `mergeCommitSha` | string or undefined                         | `mergeCommit.oid`   | set once merged                                      |

`mergeStateStatus` is requested and ignored (research R3): it cannot report "behind" here.

### LocalCiStatus (read from `commits/<sha>/status`)

| Field         | Type                                             | Notes                                               |
| ------------- | ------------------------------------------------ | --------------------------------------------------- |
| `state`       | `'pending' \| 'success' \| 'failure' \| 'error'` | the states `ci:local` posts, plus `error`           |
| `description` | string                                           | for example "Failed at: Run Tests: @endzone/league" |

`undefined` means no `local-ci` status on that commit. A green status on another commit is
`undefined` for this one.

### CheckRun (read from `commits/<sha>/check-runs`)

| Field        | Type                      | Notes                                                          |
| ------------ | ------------------------- | -------------------------------------------------------------- |
| `status`     | string                    | `queued`, `in_progress`, `completed`                           |
| `conclusion` | string (empty until done) | accepted: `success`, `skipped`, `neutral`; anything else stops |

Only the run named `Supabase Preview` is read.

### RunningCiLocal

`{ commandLine: string }`, the first matching process line, or `undefined` when the machine is free.
Printed in the machine-wait message and in the stop message after the limit.

### DeployResult

| Field       | Type                             | Notes                                                           |
| ----------- | -------------------------------- | --------------------------------------------------------------- |
| `exitCode`  | number                           | 0 means published                                               |
| `output`    | string                           | stdout and stderr, in order; the last lines go in a stop report |
| `published` | `{ shortSha, url }` or undefined | parsed from the last `Published <sha>: <url>` line              |

## Steps and stops

The five steps of FR-017, in the order they run, as a string union:

```text
'checks before the merge' | 'local-ci' | 'merge' | 'Supabase check' | 'deploy'
```

A step returns either its result or a **Stop**:

| Field    | Type     | Notes                                                          |
| -------- | -------- | -------------------------------------------------------------- |
| `step`   | ShipStep | where the run stopped                                          |
| `reason` | string   | one or two sentences, with the state, SHA or name that matters |
| `next`   | string   | what the owner does (SC-004: every stop has one)               |

## ShipReport

What the formatter prints and the entry turns into an exit code.

| Field         | Type                                                                      | Notes                                                  |
| ------------- | ------------------------------------------------------------------------- | ------------------------------------------------------ |
| `pullRequest` | number                                                                    |                                                        |
| `mergeCommit` | string (short SHA) or `'not merged'`                                      | known after the merge, or on resume                    |
| `outcome`     | `{ kind: 'published'; commit; url }` or `{ kind: 'stopped'; stop: Stop }` | exit 0 or 1                                            |
| `resumed`     | boolean                                                                   | the pull request was already merged when the run began |
| `warnings`    | string[]                                                                  | for example a failed branch deletion                   |

## Limits (constants, one file `limits.ts`)

| Name                     | Value        | Source                                      |
| ------------------------ | ------------ | ------------------------------------------- |
| `LOCAL_CI_WAIT_LIMIT_MS` | 30 minutes   | FR-006a, FR-006b                            |
| `LOCAL_CI_POLL_MS`       | 30 seconds   | research R5                                 |
| `SUPABASE_WAIT_LIMIT_MS` | 10 minutes   | FR-014, the CI job's limit                  |
| `SUPABASE_POLL_MS`       | 15 seconds   | FR-014, `guard_checks`' rate                |
| `MERGEABLE_READS`        | 5, 3 s apart | `mergeable == UNKNOWN`, research R3         |
| `MERGE_COMMIT_READS`     | 5, 3 s apart | `mergeCommit` not set right after the merge |

## Run states

```text
start
  -> read PR
       not found                     -> stop: checks before the merge
       CLOSED                        -> stop: checks before the merge
       MERGED                        -> (resume) Supabase check
       OPEN
         draft / fork / base != main / CONFLICTING / UNKNOWN (after reads) / behind
                                     -> stop: checks before the merge
         ok -> local-ci loop
                 success             -> head unchanged? -> merge
                 failure | error     -> stop: local-ci
                 pending             -> wait ... deadline -> stop: local-ci
                 none + machine busy -> wait ... deadline -> stop: local-ci
                 none + free         -> ci:local once -> read again
                 head moved          -> stop: local-ci
       merge: gh error              -> stop: merge
       merge ok -> read merge commit -> delete branch (warning on failure) -> Supabase check
  Supabase check
       failed conclusion | deadline -> stop: Supabase check
       ok -> origin/main == merge commit?
                 no                  -> stop: deploy (newer commit named)
                 yes -> yarn deploy:website
                          exit != 0  -> stop: deploy
                          exit 0     -> published
```

The only transition that merges is `OPEN` after `local-ci` is `success`. Nothing re-enters the
merge once the pull request is `MERGED`.

## Resume table

| State of the pull request on GitHub         | Where the run goes                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| `OPEN`                                      | the whole flow                                                                       |
| `MERGED`, `origin/main` is the merge commit | Supabase check, then deploy                                                          |
| `MERGED`, `origin/main` is a newer commit   | Supabase check on the merge commit, then stop at "deploy": the newer commit is named |
| `CLOSED` without a merge                    | stop, nothing done                                                                   |
