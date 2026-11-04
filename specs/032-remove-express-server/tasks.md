# Tasks: Remove the Express server

**Input**: spec.md, plan.md, research.md, quickstart.md

**Tests**: no new behavior; the moved suites keep their assertions and run where they now live.

- [x] T001 Create `packages/tools` (`@endzone/tools`) and move `src/db/**`, `src/config/{loadEnvironment,assertLocalServices}`, `drizzle.config.ts`, `src/services/{playerGenerator,playerOverallRating}` (the seeds use them) and the test-database helper into it; the root `db:*` scripts, `ci:local`, CI, the pre-commit hook and the related-tests runner point to it
- [x] T002 Move the live-game, week, scoring, stats, finalization, development and season-integrity suites to `packages/league` with `src/testing/{testDatabase,backgroundGameSimulation,liveGameTestHelpers,weekGameTestHelpers}`; rewrite the five that went through Express handlers (`advanceSeasonWeek`, `resetSeason`, `findCurrentWeek`, `StandingsCalculatorService`, `finalizeGame`) and the five instant-simulation suites (`simulateGame`, `simulateGameQuick`, `prepareTeamRoster`) against the league functions
- [x] T003 Delete `packages/backend`: server, routes, controllers, middleware, server bundle, `lib/supabase`, `userSyncService`, roster transaction and trade services, the instant-simulation wrapper, the depth-chart, player-matchup and username-rules wrappers, the CORS and port helpers, the live-game timing script that called the old API, backend docs and leftovers
- [x] T004 Delete `getApiUrl`, `API_BASE_URL` and the port-discovery utilities from `packages/shared` (nothing imported them)
- [x] T005 Remove `dev:backend`, `start:backend`, `build:backend`, `test:backend`, `PORT=3001` and `NEXT_PUBLIC_API_URL` from scripts, the dev launcher, `.env.example`, CI, `verify-build.sh`, `check-deps.sh`, the dependency rules, madge, tsconfig and Playwright
- [x] T006 Remove the Playwright specs and helpers that drove the Express API (health, live game, multi-week, week-advance guard, franchise flow, navigation) and the unused MSW handlers; keep the entry and login-page specs
- [x] T007 Update README, CLAUDE.md, AGENTS.md, CONTRIBUTING, `.cursorrules`, `docs/*` and the two skills; move the guides that described the old API and file layout to `docs/archive`
- [x] T008 Drop the backend entries from `eslint-legacy-debt.json`, keeping the moved files' entries under `packages/tools`
- [ ] T009 Run `yarn install`, typecheck, lint, `lint:arch`, prettier, `yarn test` and `yarn build`; push; `yarn ci:local` on the pushed head
- [ ] T010 Owner: `yarn db:reset` and `yarn db:demo-league` on the local Supabase; restart `yarn dev` (the old backend process may still run on 3001); close RED-25 with `/finish-issue RED-25` once this merges

## Notes

- Suites that tested only an Express handler or middleware were deleted with it: the controllers'
  tests, `api-compatibility`, `errorHandler`, `userSyncService`, the CORS and port tests, the server
  bundle test, the roster transaction and trade tests, and `depthChart`, `playerMatchup`,
  `usernameRules` and `backgroundGameSimulation.test.ts` (a test of hard-coded numbers).
- The league suite went from 103 files (600 tests) to 149 files (737 tests); `tools` runs 42 files
  (220 tests).
- `packages/website/game/noExpressAddress.test.ts` and applied migrations in
  `supabase/migrations` still contain the old address or paths on purpose.
