# Implementation Plan: The Site Goes Live by Itself After a Green Merge

**Branch**: `lpansarini/red-58-deploy-automatico-do-site-pelo-github-actions-depois-do-ci` |
**Date**: 2026-10-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/058-site-auto-deploy/spec.md`

## Summary

Every push to `main` whose CI jobs all pass publishes redzoneboss.com from that commit, through a
new `publish` job in `.github/workflows/ci.yml` that runs `scripts/deployWebsite.sh`, the script
the maintainer already runs by hand. The script becomes the one procedure for both paths:

- it checks the commit's checks (Supabase's included) and, in CI, that the commit is still `main`'s
  newest;
- it uploads a clean `git archive` copy with the project link;
- Vercel builds it with the project's own settings.

A token from a repository secret replaces the maintainer's login in CI. After the upload, a small
TypeScript check in the website package confirms the four live answers from RED-55's crawl
contract. `workflow_dispatch` re-runs CI and publishes `main`'s current commit on demand. Rollback
stays manual and documented. Research: [research.md](research.md).

## Technical Context

**Language/Version**: Bash (the deploy script), GitHub Actions YAML, TypeScript run by Node 24's
type stripping (`.nvmrc` 24.18.0; Node 22.18+ also runs it)

**Primary Dependencies**: Vercel CLI 60.1.3 through `yarn dlx` (already pinned in the script), the
`gh` CLI and `jq` preinstalled on GitHub's Ubuntu runners; no new package dependency

**Storage**: N/A

**Testing**: Vitest in the website workspace (site project) for the live check; the deploy
script's paths checked with `--dry-run` locally; the workflow proven by the first real publish
(quickstart)

**Target Platform**: GitHub-hosted `ubuntu-latest` runners; Vercel (Hobby) project for
redzoneboss.com, not connected to Git

**Project Type**: release pipeline for the existing monorepo (no application code changes)

**Performance Goals**: the site serves a merged change within 10 minutes of the last CI job
passing (SC-002); the publish job itself takes about 3 to 5 minutes (Vercel build included)

**Constraints**:

- repository private on GitHub Free: no environments, no branch protection;
- the Vercel project stays unconnected to Git;
- the agent never runs a production deploy;
- the token never appears in the repository or logs.

**Scale/Scope**:

- one workflow job and one change to the existing deploy script;
- one TypeScript module with its test and a one-line Vitest include;
- three docs.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                           | How this plan complies                                                                                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-Driven from Linear          | Started with `/start-issue RED-58`; spec holds the issue verbatim; every change maps to FR-001…FR-013 (see Project Structure).                                                                                                               |
| II. Tested Rules                    | No simulation rule or bug fix. The live check ships with a Vitest test, shown to fail when a wrong answer is not reported. The script's behavior is proven by `--dry-run` runs and by the first publish (quickstart).                        |
| III. Code Organization              | `checkLiveSite/checkLiveSite.ts` with `types.ts` and a co-located test, camelCase, one responsibility, under 150 lines. Bash script stays one file. Comments only for non-obvious whys.                                                      |
| IV. Server-Authoritative Simulation | Not touched.                                                                                                                                                                                                                                 |
| V. Isolated Environments and Data   | No machine reaches the real Supabase project; the job only reads the Supabase check through GitHub's API. Migrations still reach the real project only through Supabase's integration on push to `main`. Nothing local points to production. |
| Quality Gates                       | Full suites, typecheck, lint, Prettier before the PR. No UI change, so no `/jogar` check beyond the live check. Dev servers untouched.                                                                                                       |

Result: PASS, no deviations.

Post-design re-check (after Phase 1): PASS. The design adds no dependency, touches no application
code, and keeps the real project out of reach.

## Project Structure

### Documentation (this feature)

```text
specs/058-site-auto-deploy/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1: the publish run and its guards
├── quickstart.md        # Phase 1: validation, including the user's one-time setup
├── contracts/
│   ├── publishJob.md    # The workflow job: triggers, guards, outputs
│   ├── deployScript.md  # scripts/deployWebsite.sh in both modes
│   └── liveCheck.md     # The live check's addresses, answers, output and exit codes
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
.github/workflows/ci.yml                       # + workflow_dispatch; + publish job        FR-001…FR-003, FR-005, FR-007, FR-008
scripts/deployWebsite.sh                       # CI mode, check guard, newest-commit guard  FR-002…FR-005, FR-007, FR-009, FR-011
packages/website/scripts/checkLiveSite/
├── checkLiveSite.ts                           # the four answers, retries, CLI entry       FR-006
├── checkLiveSite.test.ts                      # Vitest, site project                       FR-006
└── types.ts
packages/website/vitest.config.ts              # site project includes scripts/**           FR-006
README.md                                      # Website, Deployment, rollback              FR-010, FR-012, FR-013
CLAUDE.md                                      # deploy:website line, automatic publish     FR-012
docs/DATABASE_MIGRATIONS.md                    # order: Supabase check, then the site       FR-009, FR-012
```

**Structure Decision**: the pipeline lives where CI already lives (`ci.yml`) and where the manual
publish already lives (`scripts/deployWebsite.sh`), so there is one entry per path and one
procedure behind both. The live check sits in the website package because it encodes the site's
crawl contract and gets the workspace's test, typecheck and lint for free.

## Design

### Publish job (`ci.yml`)

- Trigger: the workflow adds `workflow_dispatch`; the job runs on `push` to `main` and on
  `workflow_dispatch` from `main` (`if:` on `github.ref` and `github.event_name`).
- `needs: [lint, test, build, migrations]`.
- `concurrency: { group: publish-site, cancel-in-progress: false }`.
- `permissions: { contents: read, checks: read }`.
- `env`: `GH_TOKEN: ${{ github.token }}` and the two Vercel IDs as plain values. The token is
  set only on the deploy step: `VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}`.
- Steps:
  1. checkout;
  2. corepack and setup-node, as in the other jobs;
  3. `bash scripts/deployWebsite.sh`;
  4. `node packages/website/scripts/checkLiveSite/checkLiveSite.ts https://redzoneboss.com`;
  5. the deployment address and the check's lines go to `$GITHUB_STEP_SUMMARY`.

### Deploy script (`scripts/deployWebsite.sh`)

- Mode: CI when `GITHUB_ACTIONS=true`, terminal otherwise.
- **Commit**:
  - CI: `GITHUB_SHA`, after confirming it is `main`'s head through the API (exit 0 with a notice
    if not, R4);
  - terminal: `origin/main` after a fetch, as today.
- **Check guard (R5)**: the commit's latest check runs, minus "Publish site".
  - `Supabase Preview` must be present.
  - A completed check with a conclusion other than `success`, `skipped` or `neutral` refuses.
  - Pending checks: CI polls every 15 s for up to 10 minutes; the terminal refuses at once.
- **Link**:
  - CI: requires `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, and writes
    `.vercel/project.json` into the copy;
  - terminal: copies `packages/website/.vercel/project.json`, as today.
- **Upload**: `git archive` of the commit into a temporary folder. Then
  `yarn dlx vercel@60.1.3 deploy --prod --yes --cwd <copy>`, with `--token "$VERCEL_TOKEN"` in CI.
  Stdout is the deployment address. It is printed with the commit and, in CI, written to
  `$GITHUB_STEP_SUMMARY`.
- **Dry run**: `--dry-run` runs every guard and prints the copy's files and the command, without
  uploading (both modes).
- Messages name what failed: a missing secret, the failing or missing check, a pending check that
  timed out.

### Live check (`checkLiveSite.ts`)

- Exports `checkLiveSite(baseUrl, { fetch, wait, attempts })`, which returns one result per
  address. The CLI entry runs only when the file is executed directly.
- Addresses and expected answers are the contract's ([contracts/liveCheck.md](contracts/liveCheck.md)).
- It requests with `redirect: 'manual'`, so a redirect is a wrong answer. Each address is tried
  up to 3 times, 5 s apart. A network error counts as a wrong answer.
- Exit code 0 when all four match; otherwise 1, with one line per address either way.

### Docs

- **README**:
  - Website: automatic publish, the token setup and the manual fallback.
  - Deployment: "publish now", re-running a failed publish, and rollback with the promote note
    (R8).
- **CLAUDE.md**: the `deploy:website` line says it is the fallback, and that publishing happens
  after a green `main`.
- **`docs/DATABASE_MIGRATIONS.md`**: the site publish waits for the Supabase check (R1), and what
  that check is known to prove.

## Complexity Tracking

No constitution violations to justify.
