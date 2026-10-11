# Research: The Site Goes Live by Itself After a Green Merge

Findings gathered on 2026-10-11 for [plan.md](plan.md).

## R1. Does the "Supabase Preview" check on `main` report the production migration?

- **Decision**: the publish waits for the commit's `Supabase Preview` check (app `supabase`) to
  complete, and refuses to publish unless it concluded `success`. The check reports the production
  deployment: on 2026-10-11 the user compared the dashboard's deployment history for `28aebee` and
  `d1c85b4` with the check times on GitHub, and they match (quickstart step 1).
- **Evidence**:
  - Every commit on `main` since the integration was connected (`28aebee`, 2026-10-08) has exactly
    one `Supabase Preview` check run; the commits before it (`c7a7388`, `49feb0a` and older) have
    none. Its `details_url` is the production project's dashboard
    (`supabase.com/dashboard/project/jqkdpzclcskepndtejxk`), and its output has no title or summary.
  - Timing on the first real deployment: `28aebee` was pushed at 13:04:59 UTC; the check started
    at 13:05:35 and completed at 13:05:40 with `success`. That deployment applied the four first
    migrations (1,792 players included), which the user confirmed in the dashboard right after
    (`specs/006-ci-applies-migrations/tasks.md`, T006). Migration commits since (`040802b`,
    `0b62c0d`, `2f7d754`) and commits without migrations all take 3 to 5 seconds.
  - Supabase's GitHub integration docs describe the check and the "required status check" advice
    for preview branches only; they say production pushes deploy when "Deploy to production" is on,
    and do not say how a production result is reported.
  - No production deployment has failed since the integration was connected, so a failing
    conclusion was never observed. RED-6's history fix happened before the first push
    (`specs/006-ci-applies-migrations/tasks.md`, T006).
- **Alternatives considered**:
  - Query the production branch's status through Supabase's Management API: needs an access token
    for the account that holds the real project, which no machine or workflow here has
    (constitution V keeps the real project out of reach).
  - Skip the publish on commits that touch `supabase/migrations`: rejected by the user
    (Clarifications, option 3).

## R2. Publishing from a runner without the Git integration

- **Decision**: the runner uploads the same clean `git archive` copy the terminal path uploads,
  with `vercel deploy --prod --yes --token "$VERCEL_TOKEN"`, and Vercel builds it with the
  project's own settings and variables (`packages/website/vercel.json`, Root Directory
  `packages/website`). The project link is written into the copy as `.vercel/project.json` from
  `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, exactly where the terminal path copies the local link.
- **Rationale**:
  - Vercel's guide for GitHub Actions uses the CLI with a token and treats it as the alternative to
    the Git integration; nothing in it needs the project connected to a repository.
  - The guide passes the token with `--token` and keeps the IDs in `.vercel/project.json`; it does
    not promise that the CLI reads the IDs from the environment, so the copy carries the file.
  - Without `--prebuilt`, Vercel builds on its side, so the runner needs no Supabase, PostHog or
    analytics variables and the build stays the one users get today.
  - The copy has no `.git`, so the CLI sends no commit metadata; Hobby's limits on Git deployments
    of private organization repositories do not come into it, as with today's manual deploys.
  - The Vercel CLI refuses production deploys it attributes to an AI agent (`CLAUDECODE`,
    `AI_AGENT`); a GitHub runner sets neither.
- **Alternatives considered**:
  - `vercel pull` + `vercel build` + `vercel deploy --prebuilt` (the guide's main example): builds
    on the runner, needs the production variables pulled into the runner, and makes the build differ
    from the manual path. Rejected.
  - A marketplace action wrapping the CLI: a third-party dependency holding the token. Rejected.

## R3. Where the publish runs, and how it waits for CI

- **Decision**: a `publish` job ("Publish site") in `.github/workflows/ci.yml`:
  - `needs: [lint, test, build, migrations]`, so it starts only when every CI job of the same run
    succeeded (a failed, cancelled or skipped need skips it);
  - `if: github.ref == 'refs/heads/main' && (github.event_name == 'push' || github.event_name ==
'workflow_dispatch')`, so pull requests never publish;
  - the workflow gains `workflow_dispatch`, so "publish now" re-runs the whole CI on `main`'s current
    commit before publishing (Clarifications, Q1); "Re-run failed jobs" on a red publish retries the
    publish alone.
- **Rationale**: one workflow, one graph, and GitHub enforces "every job green" itself. A separate
  workflow on `workflow_run` would attach its checks to whatever `main` points to when it starts,
  and needs its own green-CI logic.
- **Alternatives considered**: `workflow_run` on "CI Pipeline" (above); a dispatch-only workflow
  that trusts the commit's existing checks (faster "publish now", but a second entry point with its
  own guard). Rejected for one entry point.

## R4. Only the newest `main` commit is published

- **Decision**:
  - job-level `concurrency: { group: publish-site, cancel-in-progress: false }`: one publish runs at
    a time, and a newer waiting publish replaces an older waiting one;
  - before uploading, the script compares the commit with `main`'s current head
    (`gh api repos/{owner}/{repo}/commits/main`) and, in CI, exits 0 with a notice when they
    differ, because a newer commit will publish itself.
- **Rationale**: concurrency alone orders publishes by when their job became ready, not by commit
  age. A slow CI on commit A and a fast one on a later commit B would publish B, then A. The head
  check closes that gap.
- **Alternatives considered**: `cancel-in-progress: true` would abort a running upload half way;
  rejected.

## R5. The green-CI guard, shared by both paths

- **Decision**: the script lists the commit's latest check runs (the API's default
  `filter=latest`, one per name) and ignores the publish job's own check ("Publish site"). Then:
  - any check that completed with a conclusion other than `success`, `skipped` or `neutral` refuses
    the publish;
  - `Supabase Preview` must be present (R1);
  - pending checks: the runner waits for them (15-second polls, 10 minutes at most) and the
    terminal refuses at once, as today.
- **Rationale**: in CI the job's own check is in progress while it runs, and in the terminal a red
  automatic publish (an expired token) must not block the manual fallback. `filter=latest` makes a
  re-run that passed count instead of the first attempt that failed.
- **Alternatives considered**: skipping the guard in CI because `needs` already covers GitHub's
  jobs; rejected because the Supabase check is not a job of this workflow.

## R6. The live check after publishing

- **Decision**: `packages/website/scripts/checkLiveSite/checkLiveSite.ts`, a dependency-free
  TypeScript module with a command-line entry, run by Node's built-in type stripping (Node 24 in
  CI, `.nvmrc`; Node 22.18+ also runs it). It requests `/`, `/robots.txt`, `/sitemap.xml` and
  `/nao-existe` on the given base URL without following redirects, expects 200, 200, 200 and 404,
  tries each address up to three times, five seconds apart, prints one line per address, and exits 1
  naming every address that stayed wrong. `/jogar` stays out (its answer follows the game's release
  flag).
- **Rationale**: the four answers are RED-55's crawl contract. In TypeScript next to the site it
  gets Vitest, typecheck and lint through the website workspace (site project), with no new
  dependency and no root test runner. The retries absorb the seconds between the alias moving and
  the edge serving it.
- **Alternatives considered**: a bash script with `curl` (no test runner for bash in this
  repository); `vercel inspect` (proves the deployment, not what visitors get).

## R7. Credentials and their scope

- **Decision**:
  - `VERCEL_TOKEN`: a repository secret, created by the account owner at Vercel → Account
    Settings → Tokens, scoped to the team that holds the site's project, with an expiration; it is
    passed only to the publish job's deploy step.
  - `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`: plain values in the workflow, copied from the main
    checkout's `packages/website/.vercel/project.json`; they identify the project and grant
    nothing.
  - The job's `GITHUB_TOKEN` gets `contents: read` and `checks: read` only.
- **Rationale**: GitHub Free on a private organization repository has no environments or
  environment secrets, so the secret is repository-level; it reaches only jobs that reference it,
  and no pull_request job does. GitHub masks it in logs.
- **Alternatives considered**: storing the IDs as secrets too (hides nothing worth hiding, one more
  step for the user); repository variables (`vars`), also fine but one more manual step.

## R8. Rollback

- **Decision**: documented, not automated (Clarifications, Q3): Vercel → the project →
  Deployments → the previous production deployment → Instant Rollback, or
  `yarn dlx vercel@60.1.3 rollback` from a logged-in terminal. After a rollback, Vercel stops
  auto-assigning production to new deployments until one is promoted, so the README says the next
  publish needs `vercel promote` or a promote in the dashboard.
- **Rationale**: Vercel's Instant Rollback docs say a rollback turns off auto-assignment of
  production domains until a deployment is promoted (`vercel promote <url>`), and that Hobby can
  roll back only to the immediately previous deployment. Without the note, the next automatic
  publish would build but not go live, and the live check would pass against the rolled-back
  version without anyone noticing. The publish step therefore prints the deployment's address
  next to the commit, so a mismatch is visible.
