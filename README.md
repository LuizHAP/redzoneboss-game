# Endzone Simulator

Endzone Simulator is an NFL football manager simulation game played in the browser. Players manage a franchise, call plays in real time, and compete through seasons.

**Tech Stack:** React 19 (Vite, TanStack Router, Tailwind CSS, Radix UI), Express.js + Drizzle ORM + Supabase Postgres, Zod schemas (shared), Supabase Auth.

**Workspace:** Monorepo with `@endzone/shared`, `@endzone/backend`, and `@endzone/frontend` packages.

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
git clone https://github.com/endzone-manager/endzone-simulator.git
cd endzone-simulator

# Install dependencies
yarn install
```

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
VITE_SUPABASE_URL=http://127.0.0.1:54421
VITE_SUPABASE_ANON_KEY=<anon key from supabase status>
```

Then build the database from the migrations, which bring the 2026 season at week 1:

```bash
yarn db:reset
```

To have every reset create your account, add `LOCAL_ACCOUNT_EMAIL` and `LOCAL_ACCOUNT_PASSWORD` to
`.env.development.local`. Otherwise sign up in the app with any e-mail; there is no confirmation
step. `yarn db:studio` opens Supabase Studio. Run one dev stack at a time, and restart the backend
after a reset.

Schema changes go through migrations, which Supabase applies to the real project on a push to main:
see [Database migrations](docs/DATABASE_MIGRATIONS.md).

## Development

```bash
# Run shared, backend, frontend and website concurrently
yarn dev

# Or run individual workspaces:
yarn dev:shared    # Shared package only
yarn dev:backend   # Backend only
yarn dev:frontend  # Frontend only
yarn dev:website   # Website only
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Website: http://localhost:3000

Each side also runs alone. `yarn dev:backend` needs nothing else. `yarn dev:frontend` talks to the
backend at `VITE_API_URL`, so it can use one running elsewhere
(`VITE_API_URL=https://api.example.com/api yarn dev:frontend`) as long as that backend's
`CORS_ORIGIN` includes `http://localhost:5173`.

## Website

The landing page at redzoneboss.com lives in `packages/website` (`@endzone/website`), a Next.js
app on the same dependencies as the rest of the repository. `yarn dev` starts it with the rest;
`yarn dev:website` starts it alone.
It reads the root env files: put `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the local URL and anon key) in `.env.development.local`. In
development it refuses to start when they point anywhere but this machine. The newsletter form
writes to `newsletter_signups`.

The site's Vercel project, in the account that holds redzoneboss.com, is **not connected to Git**:
this repository is private and belongs to a GitHub organization, which Vercel's Hobby plan cannot
deploy through Git. Publishing is manual, from a clean copy of `origin/main`:

```bash
yarn deploy:website            # publishes origin/main to redzoneboss.com
yarn deploy:website --dry-run  # shows what would be uploaded, without deploying
```

The script refuses when CI on `origin/main` is not green, uploads only the files git tracks (no
`.env`, no `node_modules`, no local changes), and Vercel builds them with the project's settings
and variables. `packages/website/vercel.json` holds the install and build commands.

Once per machine, log in and link the project (the link stays in the git-ignored
`packages/website/.vercel/`):

```bash
cd packages/website
yarn dlx vercel@60.1.3 login
yarn dlx vercel@60.1.3 link     # pick the existing redzoneboss.com project
```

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

Each part is published on its own: the website (see [Website](#website)) and the game's frontend
on Vercel, in the account that holds redzoneboss.com, and the backend on any Node 24 host.

### Game frontend on Vercel

`packages/frontend/vercel.json` holds the install and build commands, the output folder and the
rewrite that serves the app on every route. The game gets its own Vercel project from this
repository, next to the site's:

- **Root Directory**: `packages/frontend`.
- **Node.js version**: 24.x.
- **Environment variables** (Preview and Production):
  - `ENABLE_EXPERIMENTAL_COREPACK=1`, so Vercel installs with the Yarn 4 that `packageManager`
    names instead of Yarn 1;
  - `VITE_API_URL`, the backend's API address, such as `https://api.example.com/api`;
  - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, the Supabase project's URL and anon key.

The `VITE_*` values are read at build time; change them and redeploy. Without `VITE_API_URL` the
build calls `http://localhost:3001/api`.

### Backend on a Node host

```bash
yarn install --immutable
yarn build:backend    # type check, then one bundled file: packages/backend/dist/server.js
yarn start:backend    # node dist/server.js
```

It reads only environment variables:

| Variable                                                         | Value                                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `NODE_ENV`                                                       | `production`                                                           |
| `PORT`                                                           | the port the host gives it                                             |
| `CORS_ORIGIN`                                                    | the game's origins, comma-separated, such as `https://redzoneboss.com` |
| `DATABASE_URL`                                                   | the Supabase Postgres connection string                                |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | the Supabase project's URL and keys                                    |

The host's health check calls `GET /api/health` (also `/api/health/ready` and `/api/health/live`).
In production mode the backend also reads a `.env` at the repository root when there is one. On a
developer machine that file points to the real project, so a local run of the production build
sets the local values in the shell, which win over the file.

## Testing

```bash
# Run all unit and integration tests
yarn test

# Run workspace-specific tests
yarn test:backend
yarn test:frontend
yarn test:e2e
```

## Documentation

All technical guides and design documents live under [`docs/`](docs):

- [Documentation overview](docs/README.md)
- [Project architecture & file structure](docs/FILE_STRUCTURE.md)
- [Coding style guide](docs/STYLE_GUIDE.md)
- [Testing guidelines](docs/TESTING.md)
- [Project run instructions](docs/RUNNING_PROJECT_GUIDELINES.md)

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for our guidelines on reporting issues, writing code, and submitting pull requests.

## License

This project is licensed under the MIT License (see `package.json`).
