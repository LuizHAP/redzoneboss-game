# Contract: `scripts/deployWebsite.sh`

Run as `yarn deploy:website [--dry-run]` in a terminal, or `bash scripts/deployWebsite.sh` in the
publish job.

## Modes

| Item           | Terminal (`GITHUB_ACTIONS` unset)              | CI (`GITHUB_ACTIONS=true`)                                             |
| -------------- | ---------------------------------------------- | ---------------------------------------------------------------------- |
| commit         | `origin/main` after `git fetch origin main`    | `GITHUB_SHA`                                                           |
| newest check   | implicit (it is `main`'s head)                 | must equal `main`'s head, else exit 0 with a notice                    |
| pending checks | refuse                                         | wait, 15 s polls, 10 minutes at most                                   |
| project link   | copies `packages/website/.vercel/project.json` | writes `.vercel/project.json` from `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` |
| credential     | the logged-in Vercel CLI                       | `--token "$VERCEL_TOKEN"`                                              |
| summary        | stdout                                         | stdout and `$GITHUB_STEP_SUMMARY`                                      |

## Check guard (both modes)

Reads `GET /repos/{owner}/{repo}/commits/{sha}/check-runs` (latest run per name) and ignores
"Publish site".

- Refuses when any completed check concluded other than `success`, `skipped` or `neutral`. The
  message names each one.
- Refuses when no `Supabase Preview` check exists: "Supabase has not reported on <sha>; check the
  GitHub integration (docs/DATABASE_MIGRATIONS.md)".
- Refuses when no check exists at all, as today.

## Exit codes

| Code | Meaning                                                             |
| ---- | ------------------------------------------------------------------- |
| 0    | published; or `--dry-run` finished; or CI skipped an older commit   |
| 1    | refused: a guard failed, a credential or the local link is missing  |
| ≠ 0  | the Vercel CLI failed (upload or remote build); its output is above |

## Output

- `Deploying <sha7> to production (redzoneboss.com)`, then the CLI's progress on stderr.
- On success: `Published <sha7>: <deployment address>`.
- The token is never echoed. In CI, GitHub masks it as well.
