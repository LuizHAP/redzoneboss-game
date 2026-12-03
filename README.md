# Redzone Boss

Redzone Boss is an NFL football manager simulation game played in the browser. Players manage a franchise, call plays in real time, and compete through seasons.

**Tech Stack:** React 19 (Next.js App Router, Tailwind CSS, Radix UI), Drizzle ORM + Supabase Postgres (Server Components and Server Actions), Zod schemas (shared), Supabase Auth.

**Workspace:** Monorepo with `@endzone/shared`, `@endzone/database`, `@endzone/league`, `@endzone/tools` and `@endzone/website` (the site and the game) packages. The match engine, `@endzone/engine`, is a private package from [LuizHAP/redzoneboss-engine](https://github.com/LuizHAP/redzoneboss-engine); installing needs read access to it (see [The private engine](#the-private-engine)).

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Local database](#local-database)
- [Development](#development)
- [Website](#website)
- [Deployment](#deployment)
- [Testing](#testing)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Features

- Franchise management: draft, trade, roster building, and scouting
- Real-time play calling with detailed outcomes from the simulation engine
- Season and game simulation with comprehensive statistics and standings
- Responsive web client
- Headless RL environment for AI agent training

## Prerequisites

- Node.js 24.18.0 — the exact version is pinned in `.nvmrc` (`nvm use`)
- Yarn 4 — do not install it; run `corepack enable` and the version pinned by
  `packageManager` in `package.json` is resolved automatically
- Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development) (the local
  auth service and Postgres database)

## Installation

```bash
# Clone the repo
git clone https://github.com/LuizHAP/redzoneboss-game.git
cd redzoneboss-game

# Install dependencies
yarn install
```

### The private engine

The match engine (`@endzone/engine`) is a private package on GitHub Packages, published from
[LuizHAP/redzoneboss-engine](https://github.com/LuizHAP/redzoneboss-engine). `yarn install` reads it with the
token in `GITHUB_PACKAGES_TOKEN`, which needs read access to that package:

```bash
gh auth refresh -h github.com -s read:packages
export GITHUB_PACKAGES_TOKEN=$(gh auth token)
```

Without that access the install stops at the engine, so the game can't run from a public clone.
The site's Vercel project reads the package with a classic token (`read:packages`) in the same
variable.

## Local database

The game data lives in Supabase Postgres, and development runs only against a local Supabase:

```bash
yarn db:start     # start the local Supabase (Docker), on ports 544xx
supabase status   # prints the local URLs and keys
```

Put the local values in `.env.development.local` at the repository root. Git ignores it, and it
wins over `.env` in development:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54422/postgres
SUPABASE_URL=http://127.0.0.1:54421
SUPABASE_ANON_KEY=<anon key from supabase status>
SUPABASE_SERVICE_ROLE_KEY=<service role key from supabase status>
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon key from supabase status>
```

Then build the database from the migrations, which bring the 2026 season at week 1:

```bash
yarn db:reset
```

To have every reset create your account, add `LOCAL_ACCOUNT_EMAIL` and `LOCAL_ACCOUNT_PASSWORD` to
`.env.development.local`. Otherwise sign up in the app with any e-mail; there is no confirmation
step. `yarn db:studio` opens Supabase Studio. Run one dev stack at a time, and restart the site's dev server
after a reset. `supabase/config.toml` sends sign-in links back to `http://localhost:3000/play`;
after a change there, restart the local Supabase (`yarn db:stop && yarn db:start`).

The players are the real 2026 NFL rosters, as of the date in their migration's header. To refresh
them, download the nflverse files listed in
[`specs/060-real-rosters/quickstart.md`](specs/060-real-rosters/quickstart.md) into a folder outside
the repository and run `yarn db:real-rosters <folder>`: it writes a new migration and prints a
report (ratings, starters, payrolls).

Schema changes go through migrations, which Supabase applies to the real project on a push to main:
see [Database migrations](docs/DATABASE_MIGRATIONS.md).

## Development

```bash
# Run shared and the website (the site and the game) concurrently
yarn dev

# Or run individual workspaces:
yarn dev:shared    # Shared package only
yarn dev:website   # Site and game only
```

- Game: http://localhost:3000/play
- Website: http://localhost:3000

`yarn dev:website` runs the site and the game alone, without the shared watcher.

## Website

The landing page at redzoneboss.com and the game under `/play` live in `packages/website`
(`@endzone/website`), one Next.js app on the same dependencies as the rest of the repository. The
site's pages are in `app/(site)/`, the game's pages in `app/play/` and the game's code in `game/`
(alias `@game/*`). `yarn dev` starts it with the rest; `yarn dev:website` starts it alone.
It reads the root env files, with the `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` above in `.env.development.local`. In development it refuses
to start when they point anywhere but this machine. The site and the game share the Supabase
session, kept in cookies; the site's header and hero link to `/play` ("Jogar", or "Continuar" with
a session). The newsletter form writes to `newsletter_signups`.

The game is not released yet: the `game` row of the `feature_flags` table keeps every `/play`
address closed (404) and the site's button hidden while it is off, which is how every database
starts. Locally, turn it on with
`psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`;
`yarn db:reset` turns it off again.

The site's Vercel project, in the account that holds redzoneboss.com, is **not connected to Git**.
Instead, every push to `main` whose CI passes publishes that commit: the
"Publish site" job in `.github/workflows/ci.yml` runs `scripts/deployWebsite.sh`, then checks four
live answers on redzoneboss.com (`/`, `/robots.txt` and `/sitemap.xml` answer 200, `/nao-existe`
404). The job waits for the commit's `Supabase Preview` check, so the site never goes out ahead of
its migrations, and publishes only `main`'s newest commit. The run's summary shows the commit, the
deployment address and the live answers.

While GitHub Actions does not run, `yarn ship <PR>` is how a pull request is merged and published.
It runs five steps: it checks the pull request (open, ready, no conflicts, not behind `main`, the
Vercel link present); it reads the head's `local-ci` status, waiting for a pending one and running
`yarn ci:local` once when there is none, and goes on only when it is green; it squash-merges with
`gh pr merge --squash --match-head-commit` and deletes the remote branch; it waits for the
`Supabase Preview` check on the merge commit; and it runs `yarn deploy:website`. Every stop names its
step and what to do, and running it again on a merged pull request resumes after the merge.

`yarn deploy:website` stays for a publish without a merge, from a clean copy of `origin/main`:

```bash
yarn deploy:website            # publishes origin/main (site and game) to redzoneboss.com
yarn deploy:website --dry-run  # shows what would be uploaded, without deploying
```

While GitHub Actions does not run for this repository (the account's billing), `yarn ci:local
[commit]` runs the CI jobs on a clean copy of a pull request's head (the migrations applied from
zero on a second local Supabase, on ports 564xx) and posts the result as the commit's `local-ci`
status; the deploy script then accepts a green `local-ci` on `main`'s commit, or on the head of
the pull request it was merged from when the two have the same files, in place of the Actions jobs.

The script refuses when CI on the commit is not green (a red "Publish site" does not count),
uploads only the files git tracks (no `.env`, no `node_modules`, no local changes), and Vercel
builds them with the project's settings and variables. `packages/website/vercel.json` holds the
install and build commands.

Once per machine, log in and link the project (the link stays in the git-ignored
`packages/website/.vercel/`). The login goes to its own folder, `~/.vercel-pessoal`, so the
machine's default Vercel login can stay on another account; `yarn deploy:website` uses that folder
when it exists (`REDZONE_VERCEL_CONFIG` points elsewhere):

```bash
cd packages/website
yarn dlx vercel@60.1.3 --global-config ~/.vercel-pessoal login
yarn dlx vercel@60.1.3 --global-config ~/.vercel-pessoal link     # pick the existing redzoneboss.com project
```

Once per repository, the job needs a Vercel token in the `VERCEL_TOKEN` repository secret; the team
and project IDs are plain values in `ci.yml`:

1. Vercel → Account Settings → Tokens → Create: scope the team that holds the site's project, and
   set an expiration.
2. GitHub → Settings → Secrets and variables → Actions → New repository secret `VERCEL_TOKEN`, or
   `gh secret set VERCEL_TOKEN` in your own terminal, which asks for the value.

Once in the Vercel project (moving it off `endzone-manager/website`):

1. Settings → Git: disconnect `endzone-manager/website`, and connect nothing.
2. Settings → Build and Deployment: Root Directory `packages/website`, Node.js 24.x, no command
   overrides.
3. Settings → Environment Variables: add `ENABLE_EXPERIMENTAL_COREPACK=1` for Production and
   Preview; keep the Supabase URL and keys, `NEXT_PUBLIC_SITE_URL` (`https://redzoneboss.com`),
   PostHog, GA and GTM values.
4. Run `yarn deploy:website`, then open redzoneboss.com and sign up. If it fails, use Instant
   Rollback on the previous deployment.
5. Archive `endzone-manager/website` on GitHub.

## Deployment

The site and the game are published together, as one Vercel project in the account that
holds redzoneboss.com (see [Website](#website)).

### Publishing the site again, or rolling it back

- **Publish now**: Actions → CI Pipeline → Run workflow on `main`. It runs the whole CI on `main`'s
  current commit and publishes it when every job passes.
- **A red "Publish site"**: its log names what failed: a missing or expired `VERCEL_TOKEN` (create
  a new token and replace the secret), the Supabase check (see
  [`docs/DATABASE_MIGRATIONS.md`](docs/DATABASE_MIGRATIONS.md)), or the Vercel build. After the
  fix, "Re-run failed jobs" publishes the same commit. `yarn deploy:website` works meanwhile.
- **Roll back**: Vercel → the project → Deployments → the previous production deployment → Instant
  Rollback, or `yarn dlx vercel@60.1.3 rollback` from a logged-in terminal. Hobby rolls back to the
  immediately previous deployment only. After a rollback, Vercel stops moving production to new
  deployments: the next publish builds, its live check passes against the rolled-back site, and it
  does not go live until promoted (`yarn dlx vercel@60.1.3 promote <deployment address>`, or
  Promote in the dashboard). The address is in the run's summary.

### Releases

Every `yarn deploy:website` that uploads the site ends by recording a release: an annotated tag
`v<major>.<minor>.<patch>` on the published commit, pushed to GitHub, and a GitHub Release for it.
Nothing is written to `main`. The Releases are the changelog, and the game's About page shows the
last five as "What's new" (the account menu links to it).

- **The version** comes from the pull request titles merged since the latest tag; the largest change
  wins. `feat` (`feat:` or `feat(scope):`) and `RED-n:` titles are a minor, a `!` before the colon
  or `BREAKING CHANGE` in the message is a major, anything else is a patch. The count started at
  `1.0.0`: the first release is `v1.0.1` or `v1.1.0`, and it lists only its own change.
- **What players read** are the English titles of the specs a change adds under `specs/`. A spec for
  tooling or other work no player sees opts out with a `**Player notes**: none` line in its header
  (before the first `##` heading); changes with no spec show as "Fixes and improvements".
- **Home highlights** are the features the site's home shows. A spec carries one
  `**Home highlight**: <headline> — <sentence>` line in its header (before the first `##` heading),
  in Portuguese, the headline up to 40 and the sentence up to 140 characters. For each spec the
  change adds with that line, the Release gets a `## Home highlights` section. The home shows up to
  3 highlights from the last 5 releases, newest first, within the 5 minute cache time of the
  deploy. A line the step refuses is printed (`Release: Home highlight skipped in <path>: <reason>`)
  and skipped; the release goes on. A new highlight needs no change to the home's code.
- **A release that did not finish** (the site is published, the script exited 3) is finished by
  `yarn release --commit <sha> --url <deploy address>`, which the failure message prints. It is safe
  to run again: it never moves, deletes or forces a tag, and says "Already released" when there is
  nothing to do.
- **A release whose push failed** leaves its tag only on this machine. The next deploy then counts
  that tag as the previous release, so its Release lists only the changes after it and the missed
  one never reaches the changelog. Run the Finish command (`yarn release --commit <sha> --url
  <address>`, printed by the failure) before the next deploy.
- **The record states what was published, not what is live.** A Vercel rollback is not recorded.
- **The site reads the Releases** with `GITHUB_RELEASES_TOKEN`: a fine-grained token for this
  repository only, resource owner `LuizHAP`, **Contents: Read-only**, with an expiry. Add it
  to the Vercel project's Production environment (sensitive) before the publish that ships the page;
  a variable added later reaches only later deployments. Without it, or after it expires, the page
  shows no "What's new" and no Version line, and the home shows no highlights area and no
  "NOVIDADES" item in its header (the server log has a `[releases]` warning), so renew it
  before the expiry. `GITHUB_RELEASES_REPO` (`owner/name`) points the page at another repository.

### The game on Vercel

Every publish of the site includes the game. For the game, that project also needs:

- `https://redzoneboss.com/play/**` among the real Supabase project's redirect URLs.

Releasing the game is one change in the real project's SQL Editor, with no deploy:
`update feature_flags set enabled = true, updated_at = now()::text where key = 'game'`.

## Testing

```bash
# Run all unit and integration tests
yarn test

# Run workspace-specific tests
yarn test:league
yarn test:website   # the site's and the game's tests
yarn test:e2e
```

## Documentation

All technical guides and design documents live under [`docs/`](docs):

- [Documentation overview](docs/README.md)
- [Coding style guide](docs/STYLE_GUIDE.md)
- [Testing guidelines](docs/TESTING.md)
- [Project run instructions](docs/RUNNING_PROJECT_GUIDELINES.md)

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for our guidelines on reporting issues, writing code, and submitting pull requests.

## License

This project is licensed under the MIT License (see `package.json`).
