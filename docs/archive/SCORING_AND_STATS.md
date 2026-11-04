# Scoring, Stats & Weekly Progression

This document explains how points and player/team statistics flow through the
simulation, why the architecture is shaped the way it is, and which
invariants the test suite enforces so this doesn't regress.

## Why this exists

Before this work, the simulator had three separate simulation paths that each
computed and persisted scoring/stats differently. This caused:

- Player and team totals that didn't add up to standings.
- Stats that _reset_ instead of accumulating when the season advanced a week.
- Background (non-user) games silently missing player stats entirely.
- Occasional pathological scores (one traced game hit 344-178).

See `archive/PLANO_PONTUACAO_E_STATS.md` for the full diagnosis and
fix log. This document is the durable reference for how the system works now.

## The three simulation paths

| Path                   | Where                                                                                                       | When it's used                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Instant sim**        | `packages/backend/src/simulation/matchEngine/` (`MatchEngine` class + `createMatchEngineInstance` function) | Games advanced all at once (e.g. `simulateGameQuick`)     |
| **Live game**          | `packages/backend/src/services/backgroundGameSimulation/BackgroundGameSimulationFacade.executeLivePlay`     | The user's own game, played tactically one snap at a time |
| **Background workers** | Same `BackgroundGameSimulationFacade`, via `executeBackgroundPlay`                                          | Every other game in the week, simulated automatically     |

Live games and background workers share the same play-resolution engine
(`backgroundGameSimulation/playExecution/nfl*Logic.ts`). The instant sim uses
a separate, independently-seedable engine (`simulation/playGenerator/` +
`simulation/gameState/`). Both engines now score identically (see below) —
unifying them into one engine is a follow-up, not required for correctness.

## Scoring: one source of truth

All point values live in `packages/shared/src/constants/scoring.constants.ts`:

```ts
export const SCORING = {
  TOUCHDOWN: 6,
  EXTRA_POINT: 1,
  TWO_POINT_CONVERSION: 2,
  FIELD_GOAL: 3,
  SAFETY: 2,
};
```

Every scoring code path — `gameState/helpers.ts`, `gameState/methods/scoring.ts`,
`gameState/methods/playHandling.ts` (instant sim) and
`backgroundGameSimulationFacade.ts` + `playExecution/*` (live/background) —
imports from here. Never hardcode `6`/`3`/`1`/`2` for points again; add a new
key to `SCORING` instead.

## Per-play clock timing: also one source of truth

`packages/shared/src/constants/nfl.constants.ts` exports `PLAY_TIMING`:

```ts
export const PLAY_TIMING = {
  CLOCK_RUNNING_PLAY: { MIN: 34, MAX: 48 }, // run/complete pass/sack/punt, tackled in bounds
  CLOCK_STOPPED_PLAY: { MIN: 5, MAX: 9 }, // incomplete pass
  TOUCHDOWN_PLAY: { MIN: 18, MAX: 30 }, // any touchdown
};
```

This was the root cause of the pathological-score bug: `simulatePossession()`
tried to detect "time ran out" by checking `timeRemaining <= 0` _after_
`applyPlayResult()`, but `GameState`'s `elapseTime()` already resets the clock
to a fresh 900s and bumps the quarter _inside that same call_ the instant time
crosses zero — so the check never fired, and a single drive could silently
run for up to 25 plays across multiple quarter boundaries. The fix: instead
of checking the clock, check whether the _phase_ transitioned
(`gameState.isHalftime() || isGameOver() || isOvertime()`), since those are
the only transitions where a drive must actually stop for a fresh kickoff. A
drive continuing across Q1→Q2 or Q3→Q4 is normal NFL behavior and is left
alone.

If you ever see scores creeping up again, check here first — it's almost
certainly a per-play timing value that's too low, letting too many plays fit
in a quarter.

## Player stats: accumulate, never overwrite

`packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.ts`
exposes two different write operations — using the wrong one is exactly what
broke week-over-week progression before:

- **`upsert(stats)`** — REPLACES the stored season row with the given values.
  Only correct when you already have the full, correct season total to write
  (e.g. a one-time recalculation).
- **`incrementMany(stats)`** — ADDS the given per-game deltas onto whatever is
  already stored (`col + excluded.col`), inserting a fresh row at 0 first if
  needed. This is what every live/background game must use, since each call
  represents one game's worth of stats that must stack on top of prior weeks.

`LiveGameStatsService.calculatePlayerStatsFromPlays` (used by all three
simulation paths, directly or via `finalizeGame`) uses `incrementMany`.

## Finalizing a game: one idempotent path

`packages/backend/src/services/gameFinalization/gameFinalization.ts` exports
`finalizeGame(gameId, finalScore?)` — the single place a game transitions to
`completed`. It:

1. Marks the game `completed` with the final score.
2. Updates both teams' `team_stats` row (wins/losses/ties, points for/against)
   — this is what makes standings correct _during_ the week, not just after
   `advance-week` runs.
3. Aggregates player season stats from the game's saved `plays` rows via
   `LiveGameStatsService` + `incrementMany` (see above).

It no-ops (returns `{ finalized: false, reason: 'already_completed' }`) if the
game is already `completed`, so calling it twice (e.g. a retried request) can
never double-count. All three completion sites use it:

- `BackgroundGameSimulationFacade.completeGame` (live games and background
  workers, whenever a game clock runs out)
- `scheduleController.saveLiveGameResult` (the user submits their finished
  live game)
- `scheduleController.advanceWeek`'s `completeGamesFn` (any games still
  in-progress when the season advances get force-completed with whatever
  score the worker had)

`simulation/SimulationService.recalculateSeasonStats` remains as a **separate
safety net**, not part of the normal flow: it fully rebuilds every team's
`wins/losses/ties/points_for/points_against` from scratch based on completed
games. It's idempotent (a full reset + rebuild each call) and is invoked once
at the start of `advance-week` to catch anything that fell through the cracks
during background simulation.

## Play attribution (who gets credit)

`packages/backend/src/services/stats/statsCalculators.ts` centralizes which
play types count as a pass attempt vs. a carry, since `screen`, `draw`,
`play_action`, and `qb_sneak` were added after the original `pass`/`run`
split:

- `isPassPlayType(playType)` — `pass`, `screen`, `play_action` (QB gets the
  attempt; a sack on one of these does NOT count as an attempt)
- `isRunPlayType(playType)` — `run`, `draw`, `qb_sneak` (ball carrier gets
  the carry)
- `isMadeFieldGoalResult(result)` — handles both engines' different result
  strings for a made kick (`field_goal_good` from the instant sim,
  `field_goal` from live/background)

Defensive stats (tackles, sacks, forced fumbles, defensive interceptions) are
**not** derived from these offensive plays — the primary player recorded on
an offensive play is the QB/carrier, so crediting them with a defensive stat
would attribute it to the wrong player. Real defensive attribution needs
defender IDs on the play, which neither engine produces yet.

## Test coverage (what guarantees this doesn't regress)

- `packages/backend/src/simulation/__tests__/weekRealism.test.ts` — simulates
  a full 16-game week purely in memory and checks: scores are in a realistic
  range, league-wide scoring average isn't a blowout, team yardage/play
  counts are plausible, QB/RB/WR stat lines are plausible, and the same seed
  reproduces the same game exactly (deterministic replay).
- `packages/backend/src/services/gameFinalization/gameFinalization.test.ts` — standings
  update correctly, player stats aggregate from plays (including screen
  passes and both engines' field-goal result strings), a second
  `finalizeGame` call on the same game is a no-op, and stats accumulate
  correctly across two separate games (the week-over-week case).
- `packages/backend/src/services/playerStatsTracker/dbTracking.test.ts` —
  regression coverage for the double-counting and off-by-one bugs in
  `batchUpdateStats`/`incrementGamesPlayed`.
- `packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.test.ts`
  — `incrementMany` sums deltas across multiple calls instead of replacing.
- `packages/backend/src/services/backgroundGameSimulation/__tests__/teamStatsTracker.test.ts`
  — `screen`/`play_action` count as passing yards, `draw`/`qb_sneak` count as
  rushing yards.
