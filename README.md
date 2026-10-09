# Endzone Simulator

Endzone Simulator is an NFL football manager simulation game built as an Electron desktop application. Players manage a franchise, call plays in real time, and compete through seasons.

**Tech Stack:** React 18 (Vite, TanStack Router, Tailwind CSS, Radix UI), Express.js + Drizzle ORM + Supabase Postgres, Electron, Zod schemas (shared), Supabase Auth.

**Workspace:** Monorepo with `@endzone/shared`, `@endzone/backend`, and `@endzone/frontend` packages.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Local database](#local-database)
- [Development](#development)
- [Testing](#testing)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Features

- Franchise management: draft, trade, roster building, and scouting
- Real-time play calling with detailed outcomes from the simulation engine
- Season and game simulation with comprehensive statistics and standings
- Responsive Web client and Electron desktop app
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
after a reset. The desktop app is retired and no longer opens; RED-34 removes it.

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
yarn dev:desktop   # Electron desktop app
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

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
