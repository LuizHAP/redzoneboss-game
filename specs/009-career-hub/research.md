# Research: Career Bar and HQ

Checked on 2026-10-08 against this branch rebased on `origin/main` at `040802b` (RED-5, RED-6 and
the sign-up fix merged), the plan artifact "Modo Carreira Endzone" (sections 1 and 4) and the design
handoff "Redzone Boss — handoff de design para o Claude Design".

The user decided R12 (what Resume does) and R13 (the visual design source) on 2026-10-08. Both are
recorded in the spec's Clarifications.

## R1. Where the HQ endpoint lives

- **Decision**: `GET /api/hub/:teamId` in the Express server (`packages/backend`), REST with the
  usual `{ success, data }` envelope. It follows the existing layering:
  - a router in `routes/hub.ts`;
  - a controller in `controllers/hubController/`;
  - a loading service in `services/hub/`;
  - pure builders in `domains/hub/`.
- **Rationale**:
  - The issue names this endpoint.
  - The NestJS package (P-RED-3, starting with RED-27) does not exist yet, and RED-7 (token auth)
    has not landed. Every route today is public and takes ids in the path, so the hub does the same.
  - Keeping the assembly in pure functions under `domains/hub/` lets RED-28/RED-30 move it to Nest
    without rewriting the rules.
- **Alternatives considered**:
  - GraphQL for HQ, as the architecture decision suggests for consumer-shaped data. It waits for the
    Nest package.
  - Composing the existing endpoints on the client. That is today's chain of six requests, which
    FR-018 removes.

## R2. One rule for the current week

- **Decision**: extract the rule inlined in `scheduleController.getCurrentSeason` (lines 765-790)
  into a pure `findCurrentWeek(games)` in `domains/season/findCurrentWeek/`:
  1. the earliest week with a game whose status is not `completed`;
  2. otherwise the last completed week + 1;
  3. otherwise 1.

  `getCurrentSeason` and the hub both call it, so the Schedule screen and HQ can never disagree
  (FR-017).

- **Rationale**:
  - The stored `seasons.current_week` is stale whenever the background games finish a week without
    `advance-week` (memory "season audit").
  - The Schedule screen already shows the computed week, and the spec fixes that rule.
  - A pure function over `(week, status)` pairs is testable without a database. The hub already
    loads every game of the season.
  - `getCurrentSeason` will load `week, status` for the season (about 272 small rows) instead of its
    two `limit 1` queries. The cost is negligible.
- **Alternatives considered**: a copy of the rule in the hub (two rules would drift); reading
  `seasons.current_week` (stale, see above).

## R3. The week's game card states

The server derives the state, so the rule lives in one tested function, `buildWeekCard`, which
FR-009 needs. `game` is the user's game in the current week; `next` is the user's earliest game
whose status is not `completed`, in a later week.

| `game`                     | `next`  | State        | Shows                                                           |
| -------------------------- | ------- | ------------ | --------------------------------------------------------------- |
| `scheduled` or `postponed` | any     | `gameDay`    | matchup, both records, both lineup strengths, division position |
| `in_progress`              | any     | `inProgress` | same as game day, with Resume                                   |
| `completed`                | any     | `weekDone`   | result, and the next opponent if there is one                   |
| none (bye)                 | present | `weekDone`   | "Bye week" and the next opponent                                |
| none                       | none    | `noGames`    | message and link to Schedule                                    |

- A final game with no next game, such as week 16 while other games of week 16 still run, is
  `weekDone`. Advancing is still needed to finish the week. Afterwards HQ shows `noGames`.
- In the playoffs, a qualified team's Wild Card game is `gameDay`. An eliminated or unqualified team
  has no game and no next game, so it gets `noGames`, as the spec's edge cases require.
- `postponed` exists in the enum, but no code path sets it. It counts as unfinished, as in R2.

## R4. Advancing by week number

The advance flow is reused, as the spec assumes. Only its input and its last request change.

- **Client** (`hooks/useAdvanceToNextWeek/`):
  - `runAdvanceWeekFlow` takes either a `week` or a `gameId`. The post-game path keeps passing the
    game and reads its week, as today.
  - The flow then:
    1. loads the week;
    2. simulates every `scheduled` game, one at a time (none is skipped in a bye);
    3. accelerates the background games;
    4. calls `advance-week` with that week.
  - The flow returns `{ ok: true, week } | { ok: false, message }` instead of always navigating. The
    post-game caller keeps its current "go to the dashboard after 1 s" behavior. HQ reloads the
    snapshot on success and shows the failure on error (FR-012).
  - The hook ignores a call while one is running (a ref, not only the disabled button) and resets
    `isAdvancing` when the flow ends, so HQ can retry (FR-011, FR-012).
- **Server** (`POST /api/schedule/advance-week`):
  - The body accepts an optional `week` (a positive integer, otherwise 400). When `week` is given:
    - it replaces the stored `seasons.current_week` as the week being closed;
    - the request is refused with 409 when any game of that week is not `completed`;
    - the season is set to `week + 1`, never "stored value + 1".

    A repeated call with the same week therefore sets the same value again. It is idempotent, so a
    double press can never advance two weeks.

  - Without `week`, the behavior is unchanged, so `advanceWeekGuard.integration.test.ts` keeps
    holding.

- **Rationale**:
  - The flow depends on the game only to read its week, and a bye has no game.
  - The stored column is often stale (R2).
  - The 409 turns a partial failure (a simulate call that failed) into a visible "the week did not
    advance", instead of moving the stored week while games are unplayed.
- **Alternatives considered**:
  - One server endpoint that plays the whole week. It duplicates the client flow and its progress
    messages, and the spec says to reuse the flow.
  - A server lock. The shared world has one player per process today, and idempotence covers the
    double press.

## R5. Bye weeks do not occur in a generated season

- **Finding**: `scheduleHelper.ts:68-84`:
  - all 32 teams play in weeks 1 to 16;
  - week 17 is empty for the whole league;
  - the comment says "one bye week per team", but the code gives none.

  With today's generator, a team never has a bye in a week that has other games. After week 16 the
  team has no game left, so HQ shows `noGames`.

- **Decision**: the bye state is built and tested anyway, because the spec requires it and a
  realistic schedule (17 games in 18 weeks) will create it:
  - backend and frontend tests use their own fixtures;
  - the quickstart creates a bye on the local database by moving the user's game of a week to week
    17 (step 6).
- **Follow-up**: propose a Linear issue for an NFL-shaped schedule with one bye per team. It is out
  of RED-9's scope.

## R6. Division order, position and records

- **Decision**:
  - **Records**: from `team_stats`, through `StandingsCalculatorService.calculateDivisionStandings`.
    This is the source the Standings screen reads. Opponent records in every HQ game use the same
    rows.
  - **Order**: the Standings screen re-sorts each division on the client:
    1. wins, descending;
    2. point differential, descending;
    3. ties keep the server's order.

    That comparator moves to `@endzone/shared/utils/divisionOrder`. `divisionStandings.tsx` and the
    hub both use it, so HQ matches the screen by construction (FR-015, SC-004).

  - **Division position**: the user's index + 1 in that order. `team_stats.division_rank` is never
    computed (always null) and is not used.
  - **Win percentage**: the domain's `winPercentage` (a tie is half a win, as in the NFL and the
    rest of the backend).
  - A team without a `team_stats` row shows 0-0-0 (spec edge case).

- **Finding to report**:
  - The Standings screen's division table prints PCT as wins / games, so a tie counts as zero.
  - With a tie in the division, HQ and that screen would print different PCT values. The order and
    the records still match.
  - Fixing the screen is out of scope. Propose a bug issue.
- **Alternatives considered**: the backend's `divisionRank` order (win percentage, then points for).
  It differs from what the screen shows, and FR-015 names the screen.

## R7. Lineup strength

- **Decision**: the average `overall_rating` of the team's starters, rounded to an integer:
  - the players with `is_starter = true`, when the team has any;
  - otherwise the players the game itself starts, from `determineStarters` in
    `simulation/roster/starterSelector.ts`, with duplicate ids counted once.

  `determineStarters` reads only `id`, `position` and `overallRating`. Its parameter type is widened
  to those three fields (a type-only change, behavior unchanged), so the hub can pass database rows
  without `convertToSimulationPlayer`, which rolls random attributes.

- **Finding**:
  - The reference data sets no starters, so every team takes the fallback today.
  - `determineStarters` picks WR3 as the best WR other than WR2, which is WR1 again. The
    duplicate-id rule keeps the average honest.
  - The simulation bug is out of scope. Propose an issue.

## R8. Roster pulse

- **Decision**:
  - The count, average overall and top three cover all of the team's players, whatever their
    status. That is the set `SalaryCapService` sums for the payroll and the set the old dashboard
    read from `/franchises/:id/roster`.
  - The top three are by overall rating, ties broken by last name.
  - The cap is `league_rules.salary_cap` (`DrizzleLeagueRulesRepository.getRules()`).
  - The payroll is shown as stored, over the cap included (RED-13).

## R9. One request, one moment

- **Decision**: a `CareerProvider` (`lib/career/`) owns the hub snapshot for the selected team. HQ
  and the career bar read the same object.
  - It loads `GET /api/hub/:teamId` whenever the location enters one of the four career routes.
  - It exposes `reload()` for "Try again" and after advancing.
  - It keeps the previous snapshot visible while a reload runs, so advancing does not flash the
    skeleton.
- **Rationale**:
  - FR-018 asks HQ to load in one request and to describe one moment. The bar shows the same week
    and record (US2), so it must read the same snapshot.
  - The app has no TanStack Query, and adding a data library for one endpoint is out of scope.
  - Refetching on each career tab costs one request of about 20 KB and keeps the bar right after a
    live game.
- **Alternatives considered**:
  - A separate light endpoint for the bar. That is two moments on HQ.
  - Caching the snapshot until HQ is revisited. The bar would be stale after a game played from
    another screen.

## R10. Where the career bar renders

- **Decision**: `routes/__root.tsx` wraps the outlet in `CareerProvider` and renders `CareerBar`
  right under the existing header, only when the pathname is `/dashboard`, `/roster`, `/schedule`
  or `/standings` and a team is selected (FR-001, FR-004).
  - The bar is `sticky` at `top-14`, under the 56 px sticky header.
  - The tabs are router `Link`s with active props (FR-003). On narrow screens the tab strip scrolls
    sideways inside itself (spec edge case).
  - The phase label maps `seasons.status`, keeping the old dashboard's labels: `regular` →
    "Regular Season", `playoffs` → "Playoffs", `upcoming` → "Upcoming", `preseason` → "Preseason",
    `completed` → "Completed".
  - With no season, the bar shows the team and the tabs without the week line.
- **Rationale**: a pathless layout route would move four route files and regenerate the route tree
  for the same result. A path allowlist in the root is one component.
- **Not changed**: Roster, Schedule and Standings keep their own headers and "Dashboard" buttons. The
  spec says those screens only gain the bar, and their links now lead to HQ at the same address.

## R11. Layout and the mobile order

- **Decision**:
  - The DOM holds three column wrappers (left, center, right).
  - Below `lg`, each wrapper is `display: contents`, so the seven blocks become items of one
    flex column, ordered with `order-*` in the FR-024 sequence: week's game card, division table,
    team card, around the league, recent results, calendar, roster pulse.
  - From `lg` up, the wrappers are flex columns in a `1fr 2fr 1.2fr` grid, as in the brief's
    wireframe.
- **Rationale**: CSS grid areas would align rows across columns and leave gaps between blocks of
  different heights. Two DOM copies would double the markup and the tests.
- **Note**: the final widths, spacing and colors come from the approved design (R13).

## R12. Resume

- **Finding**: Resume does not exist today. `lib/gamePlay/engineActions.ts:98-115`
  (`loadGameInitialization`) calls `POST /schedule/game/:id/reset` when the game is `in_progress`
  or `completed`. Reopening a game left in progress therefore restarts it from the kickoff.
- **Decision** (user, 2026-10-08): Resume opens the live game, which restarts it, as today. US1 and
  AS-2 are amended to say so. RED-9 does not touch the live game. A true resume becomes a separate
  Linear issue.
- **Alternative considered**: a true resume in RED-9. The live game would have to stop resetting a
  game whose worker is alive and rebuild the broadcast from the server, a large change to a screen
  the spec keeps as it is.

## R13. Visual design source

- **Finding**: neither linked artifact is an approved HQ design.
  - Section 1 of the plan artifact is the brief.
  - The handoff document describes today's screens.
  - The Claude Design output is not in the repository or in the user's artifacts.
  - The issue says the work starts once the design is approved, and "done" means HQ matches it on
    desktop and mobile.
- **Decision** (user, 2026-10-08): build the data, the behavior and the layout of R11 now with the
  existing tokens (`globals.css`, shadcn) and the brief's block contents. Then do a visual pass
  against the approved design before the pull request. The visual pass is a separate task group,
  gated on the design link.
- **Alternative considered**: wait for the design before any frontend work.

## R14. Removing the old dashboard

- **Removed**, each imported only by the dashboard (FR-025):
  - `components/dashboard/`, all five files: `franchiseOverview`, `quickActions`, `rosterSummary`,
    `salaryCapStatus`, `seasonProgress`;
  - `hooks/useSalaryCap/`;
  - `components/onboarding/contextualTooltip.tsx` and its test;
  - their entries in `eslint-legacy-debt.json`.
- **Rewritten**: `routes/dashboard.tsx` and `routes/dashboard.test.tsx`. The address stays
  `/dashboard` (FR-006), so the existing links to it stay valid. The page keeps
  `data-testid="dashboard-page"`, so the Playwright specs that wait for it still find it.
- **Left alone**: the disabled tutorial's targets in `lib/tutorial/tutorialContent.ts`. The tutorial
  owns them, and it is off.

## R15. Testing approach

- **Backend**:
  - Integration tests run on PGlite with `initTestDatabase({ seed: false, referenceData: true })`
    and build their own season and games. They do not depend on the local seeder, which RED-35
    removes.
  - Pure builders get unit tests.
  - Each rule gets a failing test first: the week card states, the bye, the current week, idempotent
    advance, the 409 on an unfinished week, the order matching the screen's comparator, and the
    starter fallback.
- **Frontend**:
  - Vitest and Testing Library, with MSW handlers for `/api/hub/:teamId` and the advance requests.
    Unhandled requests fail the test.
  - The tests assert what the coach sees and which requests reach the server.
- **Checks in the running app** (the quickstart), at `localhost:5173` against the local Supabase.
  The servers are never started or restarted by an agent.

## R16. Neighbors

| Issue  | Relation                                                                                     |
| ------ | -------------------------------------------------------------------------------------------- |
| RED-10 | Adds the week recap dialog and the `recap` field of the artifact's payload; not in RED-9     |
| RED-13 | Inflated salaries; the pulse shows them as stored                                            |
| RED-35 | Season by migration, no seeder; RED-9's tests build their own fixtures, so the order is free |
| RED-7  | Token auth; the hub route takes the auth middleware with the other routes when it lands      |
| RED-11 | One career per user; the hub keeps reading the shared world                                  |
