# Contract: the "Publish site" job

Lives in `.github/workflows/ci.yml` ("CI Pipeline").

## When it runs

| Event                                      | Runs?                                                   |
| ------------------------------------------ | ------------------------------------------------------- |
| `push` to `main`, all needed jobs green    | yes                                                     |
| `push` to `main`, any needed job not green | no (skipped by `needs`)                                 |
| `workflow_dispatch` on `main`              | yes, after the run's own lint, tests, build, migrations |
| `workflow_dispatch` on another branch      | no                                                      |
| `pull_request`                             | no                                                      |
| "Re-run failed jobs" on a red publish      | yes, the publish alone                                  |

Needs: `lint`, `test` (every matrix leg), `build`, `migrations`.

Concurrency: group `publish-site`, no cancel in progress. At most one publish runs; a newer
waiting publish replaces an older waiting one.

## Permissions and variables

- `GITHUB_TOKEN`: `contents: read`, `checks: read`.
- `GH_TOKEN` = `github.token`, for `gh api`.
- `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`: plain values in the workflow.
- `VERCEL_TOKEN` = `secrets.VERCEL_TOKEN`, on the deploy step only.

## Steps and outputs

1. Checkout, corepack, Node from `.nvmrc`.
2. `bash scripts/deployWebsite.sh` ([deployScript.md](deployScript.md)).
3. `node packages/website/scripts/checkLiveSite/checkLiveSite.ts https://redzoneboss.com`
   ([liveCheck.md](liveCheck.md)), only when step 2 published.
4. The job summary shows the commit, the deployment address and the four live answers.

The job's check run is named **Publish site**; the deploy script ignores it when it reads the
commit's checks.
