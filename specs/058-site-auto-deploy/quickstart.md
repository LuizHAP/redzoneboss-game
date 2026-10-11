# Quickstart: validating the automatic publish

Run from `.worktrees/red-58`. Agents never run a production deploy: steps marked **user** are the
user's.

## 1. The Supabase check (user, once, R1)

In the Supabase dashboard of the real project, open the GitHub integration's deployment history
(Branches → `main`, or Project Settings → Integrations → GitHub). Compare the deployment of
`28aebee` (2026-10-08, the first one, which applied four migrations) and of `d1c85b4` with their
`Supabase Preview` check times on GitHub (started 13:05:35 and 12:33:17 UTC, about 5 s each).

- Same times, and the deployment log is what the check links to: the check reports the production
  deployment. Nothing else to do.
- Different, or the dashboard shows deployments the check does not: tell the agent. The wait stays,
  and `docs/DATABASE_MIGRATIONS.md` says what the check does and does not prove.

Done on 2026-10-11: the user confirmed the times match.

## 2. Gates

`yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`,
`yarn build`, `yarn test`. Run them through `rtk proxy` and judge them by exit code. The website
suite includes `scripts/checkLiveSite/checkLiveSite.test.ts`, which fails if a wrong answer, a
redirect or a network error is reported as ok.

## 3. The live check against today's site

`node packages/website/scripts/checkLiveSite/checkLiveSite.ts https://redzoneboss.com` prints four
`ok` lines and exits 0. Against `https://www.redzoneboss.com` it reports the redirect on `/` as
`FAIL` and exits 1.

## 4. The deploy script without deploying

From the main checkout, which holds the project link, on this branch's script:

- `bash <worktree>/scripts/deployWebsite.sh --dry-run`: the guard reads `main`'s checks, finds
  `Supabase Preview`, prints the copy's files and the deploy command, and exits 0.
- With `GITHUB_ACTIONS=true GITHUB_SHA=<an older main commit>` and `--dry-run`: exits 0 with
  "not main's newest commit".
- With `GITHUB_ACTIONS=true GITHUB_SHA=<main's head>`, no `VERCEL_TOKEN`, and `--dry-run`: exits
  1 naming `VERCEL_TOKEN`.

## 5. One-time setup (user)

1. Vercel → Account Settings → Tokens → Create: name `github-actions-redzoneboss`, scope the team
   that holds the site's project, with an expiration (one year, say). Copy it.
2. GitHub → `endzone-manager/endzone-simulator` → Settings → Secrets and variables → Actions →
   New repository secret: `VERCEL_TOKEN`, paste. Or run `! gh secret set VERCEL_TOKEN` in this
   session and paste it at the prompt.
3. Nothing else: the project and team IDs are in `ci.yml`.

## 6. The first automatic publish (user merges, agent watches)

Merge this feature's pull request once its CI is green and the secret exists. On the `main` run:

- the "Publish site" job starts after Lint & Format, the three test legs, Build Workspaces and
  Migrations (SC-003, FR-001);
- its log shows the Supabase check found, `Published <sha7>: <deployment address>` and four `ok`
  lines; the job summary repeats them (FR-005, FR-006);
- redzoneboss.com serves this commit within 10 minutes of the last CI job (SC-002): the README's
  new text is in the published copy and `vercel ls` lists the new deployment as Production;
- the token appears nowhere: the run log shows `***` where it is used, and `git grep` on the
  branch finds no `VERCEL_TOKEN` value, only the secret's name (SC-004).

## 7. Later observations

- The first `main` run where a CI job fails shows "Publish site" skipped and the site unchanged
  (SC-003).
- Actions → CI Pipeline → Run workflow on `main` re-runs CI and publishes `main`'s current commit
  (FR-008).
- `yarn deploy:website --dry-run` still works from the main checkout after a red publish
  (FR-011).
