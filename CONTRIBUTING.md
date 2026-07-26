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

- Node.js >= 20.11 and npm >= 9 (or Yarn >= 1.22)
- Docker (for running Postgres in development)

### Setup

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/endzone-manager/endzone-simulator.git
cd endzone-simulator

# 2. Install dependencies
npm ci

# 3. Start local database for backend
docker compose up -d postgres

# 4. Run development servers
npm run dev
```

- Frontend UI: http://localhost:5173
- Backend API: http://localhost:3001

## Branching & Commits

- Create a branch named `feature/<short-description>` or `fix/<short-description>` off of `main`.
- Follow [Conventional Commits](https://www.conventionalcommits.org/) (see `commitlint.config.js`).
- Make small, focused commits with descriptive messages.

## Testing & Quality

- **Run all tests:** `npm run test`
- **Workspace tests:** `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`
- **Lint code:** `npm run lint`
- **Format code:** `npx prettier --write .`
- **Build:** `npm run build`

Ensure tests fail when your change is reverted and pass when it is applied.

## Git Hooks

We use Husky and lint-staged to enforce formatting and lint rules before commits.

```bash
npm run hooks:install
```

## Submitting a Pull Request

1. Ensure your branch is up-to-date with `main` and passes `npm run build`, `npm run lint`, and `npm run test`.
2. Push your branch to your fork.
3. Open a Pull Request against `main`.
4. Choose the appropriate template and fill out all required fields.

A passing CI and completed checklist are required before merging.

---

Thanks for helping make Endzone Simulator better for everyone! 🎉
