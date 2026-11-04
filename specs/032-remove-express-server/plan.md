# Implementation Plan: Remove the Express server

**Branch**: `lpansarini/red-32-remover-o-servidor-express` | **Date**: 2026-11-04 | **Spec**: [spec.md](spec.md)

## Summary

Move what is not Express out of `packages/backend` (database tooling to `packages/tools`, the
simulation suites to `packages/league`), delete the rest, and take the old package out of every
script, workflow, doc and env file.

## Technical Context

**Language/Version**: TypeScript, Node >=24.18, Yarn workspaces.
**Dependencies touched**: removes `express`, `cors`, `helmet`, `morgan`, `supertest` and their types
from the lockfile; `tools` keeps `drizzle-kit`, `hyparquet`, `tsx`, `dotenv`, `@supabase/supabase-js`.
**Testing**: Vitest on PGlite; the moved suites must keep passing and keep failing when the rule
they guard is reverted (checked by sampling, see tasks).
**Constraints**: no behavior change in the site; no migration change; `yarn db:*` names stay.

## Constitution Check

- I–V: no new behavior, no new screens; suites are kept, not weakened.
- VI (measurement): the spec's Measurement section is "None", a removal.
- No gate violated; nothing to justify.

## Project Structure

```text
packages/
  tools/                     # new: @endzone/tools
    package.json  tsconfig.json  vitest.config.ts  drizzle.config.ts
    src/db/**                # from backend/src/db
    src/config/**            # loadEnvironment, assertLocalServices (+ tests)
    src/measurements/**      # timeLiveGame
  league/src/testing/        # testDatabase, liveGameTestHelpers, weekGameTestHelpers
  league/src/services/...    # the moved integration suites
  backend/                   # deleted
```

Root: `package.json` scripts (`dev`, `dev:web`, `db:*`, `lint:arch`, `test`, build/start/test backend
removed), `scripts/ciLocal.sh`, `scripts/verify-build.sh`, `scripts/check-deps.sh`,
`scripts/devServers/devServers.ts`, `scripts/hooks/pre-commit`, `.github/workflows/ci.yml`,
`.dependency-cruiser.cjs`, `.env.example`, `README.md`, `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`,
`docs/*` that describe running the project, `playwright.config.ts` (backend web server),
`tests/*` (health spec and handlers pointing at 3001), `eslint-legacy-debt.json`
(the 31 backend entries leave with the package).

## Order

1. Create `packages/tools`, move `db`, `config`, `measurements`, `drizzle.config.ts`; rewire root
   scripts and CI to it; tests green.
2. Move the testing helpers and simulation suites to `league`; rewrite or delete the handler-based
   ones; tests green.
3. Delete `packages/backend`; clean scripts, workflows, env, docs, debt file, lockfile.
4. Search for leftovers (D4), run the full suite, lint, typecheck, build, `ci:local`.
