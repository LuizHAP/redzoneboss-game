# E2E & Spec Coverage

This document proves that every game-rule spec (`[GR-*]` in `GAME_RULES.md`) and
every primary user flow is covered by an automated test, and describes how the
real app is validated end-to-end through the browser.

## How the real app is validated

Playwright drives the **real** app through Chromium:

- **Frontend**: the Vite app on `http://localhost:5173`, started by Playwright
  with `VITE_E2E_AUTH=1`. In that mode `AuthProvider`
  (`packages/frontend/src/lib/auth.tsx`) uses a deterministic in-memory session
  persisted in `localStorage` instead of Supabase, so login/logout are hermetic
  and need no external credentials. The fixed test user's UUID lets the backend
  `POST /api/users/sync` upsert a matching local user, so franchise selection and
  all user-scoped data persist for the run.
- **Backend**: the real Express API on `http://localhost:3001` against the seeded
  dev database (reused if already running).

The live-game spec additionally drives the **unified simulation engine over the
real HTTP API** (`POST /api/simulation/game/:id/play` → `executeLivePlay`) and
asserts every returned state obeys the rules — this is the same engine used by
MatchEngine, the live game, and background sims ([GR-ENGINE-0]).

### Run it

```bash
npm run test:e2e            # headless, all specs (requires :5173 free)
npm run test:e2e:ui         # Playwright UI mode
```

Playwright boots the backend + a test-auth frontend automatically.

## Coverage strategy (two tiers)

1. **User flows & real-URL behavior** → Playwright specs in `tests/` (browser).
2. **Engine internals** (probabilities, per-play math) → backend unit/integration
   tests. These are deterministic and precise; asserting them through an
   auto-advancing UI would be flaky, so the UI/HTTP E2E validates the _observable_
   contract while the unit tests pin the internals. The live-game spec bridges
   the two by driving the real engine over HTTP.

## E2E specs (browser)

| Spec file                          | Covers                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `tests/auth.spec.ts`               | Login form, signup page, login authenticates, logout clears session                          |
| `tests/navigation.spec.ts`         | Dashboard, roster, schedule, standings, profile, about, help render for an authed user       |
| `tests/franchise-flow.spec.ts`     | Selecting a franchise in the UI persists and unlocks the dashboard                           |
| `tests/live-game.spec.ts`          | Live-game page renders the broadcast; unified engine driven over HTTP stays within the rules |
| `tests/home.spec.ts`               | Landing page: title, description, feature cards, nav, auth CTA                               |
| `tests/health.spec.ts`             | `/api/health`, `/ready`, `/live` contracts                                                   |
| `tests/multi-week-sim.spec.ts`     | Simulate several weeks; standings internally consistent (wins==losses, PF==PA, plausible)    |
| `tests/week-advance-guard.spec.ts` | [GR-WEEK-1] advancing is blocked (409) while a game is in progress, allowed once not         |

## Game-rule spec coverage (`[GR-*]`)

Legend — **E2E**: `tests/live-game.spec.ts` (real HTTP engine drive). **UT/IT**:
backend unit/integration test (authoritative for internals).

| Spec        | What it pins                     | Authoritative test(s)                                                                                                    | E2E                     |
| ----------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| GR-ENGINE-0 | Single-engine premise            | `services/backgroundGameSimulation/playExecution/liveStateMachine.test.ts`, `.../__tests__/liveGame.integration.test.ts` | ✅                      |
| GR-ENGINE-1 | Entry = MatchEngine              | `simulation/matchEngine/index.test.ts`                                                                                   | —                       |
| GR-ENGINE-2 | Two engines stay in sync         | `liveStateMachine.test.ts` + `liveGame.integration.test.ts` + `simulation/__tests__/scoringRealism.integration.test.ts`  | ✅                      |
| GR-ENGINE-3 | Determinism (seeded RNG)         | `simulation/__tests__/RandomGenerator.test.ts`, `simulation/kickoff/index.test.ts`, `simulation/punt/index.test.ts`      | —                       |
| GR-ENGINE-4 | Default match config             | `simulation/matchEngine/__tests__/GameModifiersGenerator.test.ts`                                                        | —                       |
| GR-CLOCK-1  | Regulation length                | `simulation/__tests__/GameState.test.ts`                                                                                 | ✅ (quarter ≤ 5)        |
| GR-CLOCK-2  | Time per play                    | `simulation/playGenerator/index.test.ts`                                                                                 | —                       |
| GR-CLOCK-3  | Clock decrement & quarter end    | `GameState.test.ts`, `liveStateMachine.test.ts` (`advanceQuarterViaSharedClock`)                                         | ✅                      |
| GR-CLOCK-4  | Two-minute warning               | `GameState.test.ts`                                                                                                      | —                       |
| GR-CLOCK-5  | Overtime                         | `GameState.test.ts`, `matchEngine/index.test.ts`                                                                         | ✅ (OT reachable)       |
| GR-FIELD-1  | Coordinate system (own-relative) | `GameState.test.ts`, `liveStateMachine.test.ts`                                                                          | ✅ (0 ≤ yardLine ≤ 100) |
| GR-FIELD-2  | First-down marker                | `GameState.test.ts`                                                                                                      | ✅                      |
| GR-DOWNS-1  | Per-play resolution order        | `GameState.test.ts`, `liveStateMachine.test.ts`                                                                          | ✅ (1 ≤ down ≤ 4)       |
| GR-DOWNS-2  | Red zone                         | `simulation/playGenerator/playCalling/index.test.ts`, `statsTracker/index.test.ts`                                       | —                       |
| GR-KICK-1   | Kickoff result                   | `simulation/kickoff/index.test.ts`                                                                                       | ✅ (post-score/half)    |
| GR-KICK-2   | Punt net                         | `simulation/punt/index.test.ts`                                                                                          | ✅ (4th-down punts)     |
| GR-CALL-1   | Normal down play-calling         | `simulation/playGenerator/playCalling/index.test.ts`, `playTypeDistribution.test.ts`                                     | —                       |
| GR-CALL-2   | Red-zone calling                 | `playGenerator/playCalling/index.test.ts`                                                                                | —                       |
| GR-CALL-3   | Fourth-down decision             | `simulation/matchEngine/__tests__/TacticalDecisionMaker.test.ts`                                                         | ✅ (4th-down tactics)   |
| GR-PASS-1   | Sack check                       | `simulation/playGenerator/passPlay/index.test.ts`                                                                        | —                       |
| GR-PASS-2   | Completion probability           | `playGenerator/passPlay/index.test.ts`                                                                                   | —                       |
| GR-PASS-3   | Interception                     | `playGenerator/passPlay/index.test.ts`                                                                                   | ✅ (turnovers legal)    |
| GR-PASS-4   | Completed yardage                | `playGenerator/passPlay/index.test.ts`                                                                                   | —                       |
| GR-RUN-1    | Run success chance               | `simulation/playGenerator/runPlay/index.test.ts`                                                                         | —                       |
| GR-RUN-2    | Run yardage                      | `playGenerator/runPlay/index.test.ts`                                                                                    | —                       |
| GR-RUN-3    | Fumble                           | `playGenerator/runPlay/index.test.ts`                                                                                    | ✅ (turnovers legal)    |
| GR-ST-1     | Field-goal success by distance   | `simulation/playGenerator/specialTeams/index.test.ts`, `GameState.test.ts` (`handleFieldGoal`)                           | ✅ (FG attempts)        |
| GR-ST-2     | PAT vs two-point                 | `playGenerator/specialTeams/index.test.ts`                                                                               | ✅ (score deltas)       |
| GR-ST-3     | Other play types                 | `playGenerator/specialTeams/index.test.ts`                                                                               | —                       |
| GR-SCORE-1  | Point values                     | `simulation/__tests__/scoring.test.ts`, `scoringInvariants.test.ts`                                                      | ✅ (no score = 1)       |
| GR-SCORE-2  | Scoring application              | `GameState.test.ts`, `scoringInvariants.test.ts`                                                                         | ✅ (non-decreasing)     |
| GR-TO-1     | Turnover statistic               | `services/backgroundGameSimulation/__tests__/teamStatsTracker.test.ts`, `simulation/statsTracker/index.test.ts`          | —                       |
| GR-TO-2     | `isTurnover` ≠ turnover stat     | `simulation/statsTracker/index.test.ts`                                                                                  | —                       |
| GR-STATS-1  | Stat accumulation                | `simulation/statsTracker/index.test.ts`, `teamStatsTracker.test.ts`                                                      | —                       |
| GR-STATS-2  | Red-zone accounting              | `simulation/statsTracker/index.test.ts`                                                                                  | —                       |
| GR-REAL-1   | Aggregate NFL targets            | `simulation/__tests__/scoringRealism.integration.test.ts`, `weekRealism.test.ts`                                         | —                       |
| GR-REAL-2   | Realism guardrail                | `scoringRealism.integration.test.ts`                                                                                     | —                       |
| GR-REAL-3   | Known gaps (tracked)             | `scoringRealism.integration.test.ts` (thresholds)                                                                        | —                       |

| GR-WEEK-1 | Block week-advance while a game is in progress | `services/backgroundGameSimulation/__tests__/advanceWeekGuard.integration.test.ts` | ✅ (`week-advance-guard.spec.ts`) |

Every `[GR-*]` spec maps to at least one authoritative automated test → **no gaps**.

## Multi-week simulation findings (data integrity)

Driving the real API to simulate multiple weeks (5 repeated runs) surfaced two
data issues. Standings are **correct** once recalculated; player stats are **not**
persisted by the bulk-sim path.

1. **Standings lag the simulation.** `POST /api/simulation/week` marks games
   completed but the season `teamStats` (wins/losses that standings read) are only
   refreshed by `recalculate-stats` (which `advance-week` calls). So standings show
   0-0 immediately after a bulk sim until a recalc runs. After recalc they are
   fully consistent: league wins == losses, pointsFor == pointsAgainst, ≤ 1 game
   per team per week, plausible records (e.g. NYJ 4-0). Validated in
   `multi-week-sim.spec.ts`.
2. **Player stats are zero in the bulk-sim path.** `saveSimulationResult`
   computes `result.playerStats` but only uses them to bump `gamesPlayed` — the
   actual passing/rushing/receiving yardage is **discarded** (only _scoring_ plays
   are persisted). So `GET /api/player-stats/leaders/:seasonId` returns players
   with `passingYards: 0` after a bulk simulation. (The live/background game path,
   which saves every play and calls `finalizeGame`, does aggregate real player
   stats — so this gap is specific to the instant `/simulation/*` endpoints.)
   **Recommended fix:** call `playerStatsTrackerService.batchUpdateStats(...)` with
   `result.playerStats` inside `saveSimulationResult`.

## Findings (minor UI issues surfaced by E2E)

1. **Home top-right overlap** — the fixed auth bar (`data-testid="auth-status"`,
   `z-10`) is overlapped by the header theme switcher at desktop widths, so a
   positional click on `logout-button` lands on the switcher. `auth.spec.ts`
   dispatches the click directly as a workaround. Consider raising the auth bar's
   stacking context or moving logout into a menu.
2. **Sticky-header nav intercepts** — the sticky header (`z-50`) intercepts
   clicks on the first `a[href="/login"]`; the hero CTA is the reliable target.
   Not a bug per se, but worth noting for future selectors.

Neither affects the simulation engine; both are cosmetic/z-index layering.
