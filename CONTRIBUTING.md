# Contributing to Endzone Simulator

Thank you for your interest in contributing to **Endzone Simulator**! We welcome all kinds of contributions—bug fixes, features, documentation improvements, tests, and more.

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Code:** Fix bugs, add features, optimize performance.
- **Documentation:** Improve or expand the guides in `docs/` or update this README.
- **Tests:** Add or enhance unit, integration, and end-to-end tests.
- **Bug Reports & Feature Requests:** File clear issues using the templates in `.github/ISSUE_TEMPLATE/`.

## Getting Started

### Prerequisites

- Node.js 24.18.0 — pinned in `.nvmrc`, so `nvm use` picks it up
- Yarn 4 via Corepack — run `corepack enable`; the exact version comes from the
  `packageManager` field, so never `npm i -g yarn`
- Docker (for running Postgres in development)

### Setup

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/endzone-manager/endzone-simulator.git
cd endzone-simulator

# 2. Install dependencies
yarn install --immutable

# 3. Start the local database
docker compose up -d postgres

# 4. Run development servers
yarn dev
```

- Game: http://localhost:3000/play
- Website: http://localhost:3000

## Branching & Commits

- Create a branch named `feature/<short-description>` or `fix/<short-description>` off of `main`.
- Follow [Conventional Commits](https://www.conventionalcommits.org/) (see `commitlint.config.js`).
- Make small, focused commits with descriptive messages.

## Testing & Quality

- **Run all tests:** `yarn test`
- **Workspace tests:** `yarn test:league`, `yarn test:website`, `yarn test:e2e`
- **Lint code:** `yarn lint`
- **Format code:** `yarn prettier --write .`
- **Build:** `yarn build`

Ensure tests fail when your change is reverted and pass when it is applied.

## Git Hooks

We use Husky and lint-staged to enforce formatting and lint rules before commits.

```bash
yarn hooks:install
```

## Submitting a Pull Request

1. Ensure your branch is up-to-date with `main` and passes `yarn build`, `yarn lint`, and `yarn test`.
2. Push your branch to your fork.
3. Open a Pull Request against `main`.
4. Fill in the template: What changed, How it was tested, Migrations. A pull request for a Linear
   issue is titled `RED-n: <the issue's title, verbatim>`; any other takes a Conventional Commit
   title (`fix: ...`).

A green `local-ci` status is required before merging.

---

Thanks for helping make Endzone Simulator better for everyone! 🎉
