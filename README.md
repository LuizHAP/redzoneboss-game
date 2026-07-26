# Endzone Simulator

Endzone Simulator is an NFL football manager simulation game built as an Electron desktop application. Players manage a franchise, call plays in real time, and compete through seasons.

**Tech Stack:** React 18 (Vite, TanStack Router, Tailwind CSS, Radix UI), Express.js + Drizzle ORM + SQLite (better-sqlite3), Electron, Zod schemas (shared), Supabase Auth.

**Workspace:** Monorepo with `@endzone/shared`, `@endzone/backend`, and `@endzone/frontend` packages.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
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
- Docker (for local Postgres database)

## Installation

```bash
# Clone the repo
git clone https://github.com/endzone-manager/endzone-simulator.git
cd endzone-simulator

# Install dependencies
yarn install
```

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
