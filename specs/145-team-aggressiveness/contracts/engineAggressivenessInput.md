# Contract: what this repository needs from the engine release

**Audience**: the engine's own spec, in `~/Documents/Projetos/Pessoal/redzoneboss-engine` (`specs/145-team-aggressiveness-input/`). This repository is public: the contract names only inputs and outputs. It says nothing about how the engine reaches them.

**Package**: `@luizhap/redzoneboss-engine`, installed here under the alias `@endzone/engine`. The next version is a minor release (provisionally `1.1.0`: an optional input, nothing removed). This repository bumps to it after PR #1 and after the release is published (T019).

## The type

```ts
export type AggressivenessLevel = 'conservative' | 'balanced' | 'aggressive';
```

The same three string values as this repository's `AggressivenessLevel`. The two declarations match structurally; neither imports the other.

## Input 1: the offensive play caller

The play caller this repository calls from `chooseBackgroundPlay` (`generateOffensivePlayCall`) takes one more, optional, trailing argument:

```ts
generateOffensivePlayCall(
  rng, downAndDistance, clock, scoreDiff, isRedZone, timeouts,
  calibration?, aggressiveness?: AggressivenessLevel
): OffensivePlayCall
```

The seventh argument is the existing `calibration`, so the level is the eighth and last. `chooseBackgroundPlay` passes `undefined` for `calibration` when it has none.

- The level is the **offense's** level at this snap. The defense is not affected (spec, Clarifications).
- The play for a conversion the coach picked (`goForItPlay`, called from `chooseConversionPlay`) takes the same optional trailing argument, so the conversion play is chosen like the level's other plays. If the engine's spec finds that the conversion play does not depend on the level, it says so and this repository passes nothing there.
- The 4th-down choice (punt, field goal, go for it) is part of the play caller's answer and follows the level too.
- Output: the same `OffensivePlayCall` as today. No new field, no new play type. The clock effect therefore comes from the pass and run mix and from the existing `hurryUp` flag, which the aggressive level sets more often. Conservative's extra clock is small and comes from the mix alone; the engine's plan measures it and sets its margin.

## Input 2: the whole-game simulation

The options of the whole-game simulation (`MatchEngineOptions`, passed to `createMatchEngineInstance`) take one more optional member:

```ts
aggressiveness?: (situation: {
  team: 'home' | 'away';
  quarter: number;
  timeRemaining: number;
  scoreDiff: number;
}) => AggressivenessLevel
```

- Before each snap where a team has the ball, the engine asks the resolver for that team's level and uses it for that snap's call. `scoreDiff` is that team's points minus the opponent's; `quarter` is `1..5` (5 is overtime); `timeRemaining` is the seconds left in the quarter or overtime period, as the engine's clock holds them.
- The resolver is pure and cheap; it may be asked once per snap.
- Output: the same `SimulationResult` as today.

## Behaviour required

1. **Absent or "balanced" is today** (FR-002). With no resolver, no level, or the level `'balanced'` on every snap, the game is **identical for the same seed**: the same plays, the same results, and the same number of random draws, so the later plays of a seeded game do not move. A test replays a set of seeds with and without the input and compares every play.
2. **Deterministic**: the same seed and the same levels give the same game.
3. **Direction of the effect** (FR-003). Relative to `'balanced'`, in the same situation:
   - `'aggressive'`: more passes and longer ones, 4th downs tried more often, fewer punts, and less clock used per play when the clock is running.
   - `'conservative'`: more runs, fewer long passes, more punts, and more clock used per play.
4. **Bounded** (FR-004). The effect is asserted as bands over a large sample, never exact values (constitution II):
   - the metrics are the pass share on a set of fixed situations, the share of long passes, the go-for-it share on 4th down at fixed distances and spots, the punt share on 4th down, and the average seconds per play;
   - for each, `'aggressive'` and `'conservative'` move the metric in the direction above by at least a margin the engine's spec sets from its sample size, and `'balanced'` stays where it is today;
   - the balanced game's league-wide rates stay inside the existing reference bands (the engine's realism suites do not move);
   - the rates with a level stay inside plausible football bands (a team does not pass on every snap or go for it on every 4th down at any level).
5. **Plays the engine already calls to run the clock** (kneel, spike) and **two-point tries and extra points** are not changed by the level.

## What this repository does with it

- `chooseBackgroundPlay` passes `levelInForce(worker, worker.possession)` unless the facade's option `aggressiveness` is `'off'`, in which case it passes nothing.
- `simulateGame` passes `aggressiveness: instantLevelResolver(homeRoster, awayRoster)`.
- Nothing is read from the engine about how a level changes a play. The league's tests assert, at the call boundary, that the level reaches the engine on every play the server calls, and, with the real engine, that the directions in point 3 hold over a large sample with its own bands.

## Release checklist (engine side)

- Engine spec written from this contract, with its own tasks and its tests first.
- Band tests of point 4 and the same-seed test of point 1 pass.
- The engine's full suite passes (realism suites included).
- Version bumped, tagged, published to GitHub Packages by the engine's CI.
- The version number is reported back to this repository's T004.
