# Endzone Simulator

Endzone Simulator is an NFL football manager simulation game played in the browser. Players manage a franchise, call plays in real time, and compete through seasons.

**Tech Stack:** React 18 (Vite, TanStack Router, Tailwind CSS, Radix UI), Express.js + Drizzle ORM + Supabase Postgres, Zod schemas (shared), Supabase Auth.

**Workspace:** Monorepo with `@endzone/shared`, `@endzone/backend`, and `@endzone/frontend` packages.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Local database](#local-database)
- [Development](#development)
- [Website](#website)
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
# Run frontend, backend, and shared workspace concurrently
yarn dev

# Or run individual workspaces:
yarn dev:shared    # Shared package only
yarn dev:backend   # Backend only
yarn dev:frontend  # Frontend only
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Website: http://localhost:3000

## Website

The landing page at redzoneboss.com lives in `packages/website` (`@endzone/website`), a Next.js
app with its own React 19. `yarn dev` starts it with the rest; `yarn dev:website` starts it alone.
It reads the root env files: put `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the local URL and anon key) in `.env.development.local`. In
development it refuses to start when they point anywhere but this machine. The newsletter form
writes to `newsletter_signups`.

The site's Vercel project, in the account that holds redzoneboss.com, builds it from this
repository: Root Directory `packages/website`, Node.js 24.x and `ENABLE_EXPERIMENTAL_COREPACK=1`;
`packages/website/vercel.json` holds the install and build commands. Its production variables
(Supabase URL and keys, `NEXT_PUBLIC_SITE_URL`, PostHog, GA and GTM IDs) stay in that project.

Moving that project from `endzone-manager/website` to this repository, once:

1. In the `endzone-manager` GitHub organization, Settings → GitHub Apps → Vercel: give it access to
   `endzone-simulator`.
2. In the Vercel project, Settings → Git: disconnect the old repository and connect
   `endzone-manager/endzone-simulator`.
3. Settings → Build and Deployment: Root Directory `packages/website`, Node.js 24.x.
4. Settings → Environment Variables: add `ENABLE_EXPERIMENTAL_COREPACK=1` for Production and
   Preview.
5. Redeploy `main`, then open redzoneboss.com and sign up. If it fails, use Instant Rollback.
6. Archive `endzone-manager/website` on GitHub.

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
