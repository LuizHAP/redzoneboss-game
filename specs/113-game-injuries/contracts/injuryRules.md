# Contract: Injury Rules (engine package)

The pure, seeded rule both simulation paths call. No database, no clock, no global state. Paths are
under `packages/engine/src/injuries/`.

## Constants (`injuryConstants.ts`, `injurySalts.ts`)

```ts
INJURY_RATE_PER_WEIGHT = 0.0006;
POSITION_WEIGHTS: Record<PositionGroup, number>; // WR 1.3, TE 1.3, DB 1.3, RB 1.3, LB 1.2, DL 1.0, OL 0.75, QB 0.6, K 0.3, P 0.3
COLLISION_PLAYS: ReadonlySet<string>; // run, pass, screen, draw, play_action, qb_sneak
INJURY_SALT: number; // scrimmage plays
INJURY_KICKOFF_SALT: number; // returned kickoffs
WEEKS_SPLIT; // 0.45 one week, 0.60 two, 0.75 three, 0.90 four to eight, else season
```

## Functions

```ts
positionGroupOf(position: string): PositionGroup

// A scrimmage play's 22, or a kickoff return's 23, from the two lineups. Ids de-duplicated; rb2 and
// the bench are never exposed.
exposedPlayers(
  offense: SimulationTeamRoster,
  defense: SimulationTeamRoster,
  kind: 'scrimmage' | 'kickoff'
): Exposed[]

// null when no injury. One draw decides whether; a second picks the player, a third the weeks, a
// fourth the name. Reads nothing about age or ratings.
drawPlayInjury(rng: RandomGeneratorInstance, exposed: Exposed[]): InjuryDraw | null

drawWeeksOut(rng): number | null        // null = season
drawInjuryName(rng, weeks: number | null): InjuryName

// The starters chosen again without the players that have an injury; players is left whole.
startersWithout(roster: SimulationTeamRoster): SimulationTeamRoster['starters']

// Marks the hurt player on the roster's own copy and chooses the starters again.
applyInjury(roster: SimulationTeamRoster, draw: InjuryDraw): void

isCollisionPlay(playType: string, kickoffReturned?: boolean): boolean
```

`exposedPlayers` returns the players in id order: the saved lineup comes back from jsonb with its keys
in another order, and the draw must not depend on it. `GameInjury.afterKickoff` marks an injury drawn on a
returned kickoff, which `readLiveGame` places after the kickoffs and tries that followed the snap.

## Guarantees

- `drawPlayInjury` is deterministic in the generator's state: the same seed and the same `exposed`
  give the same answer.
- It consumes one `rng.next()` when there is no injury; the caller owns a generator no other code
  draws from (`injurySalts.ts`), so nothing else shifts.
- `exposedPlayers` never returns a player with `injury` set.
- `startersWithout` returns the same starters as `determineStarters` of the full list when nobody is
  hurt (a parity test against the league's copy, `instantGame/determineStarters.ts`).
- `applyInjury` sets `SimulationPlayer.injury = { type: name, severity, gamesOut }` with
  `severity` `minor` (1 week), `moderate` (2 to 3), `severe` (4 or more, or season) and
  `gamesOut` the weeks or 99.

## Engine switches

`SimulationConfig.enableInjuries` (default `false`) gates the call in `createMatchEngineInstance` and in
`MatchEngine`. When true, the engine draws after every play for which `isCollisionPlay` holds, logs an
event of type `'injury'` (`description`: `"{Name} ({POS}) is hurt: {name}, out {weeks}."`, `details`: the
`GameInjury`), and returns `SimulationResult.injuries`.

## Worker funnel (`packages/league/src/services/backgroundGameSimulation/drawWorkerInjury.ts`)

```ts
drawWorkerInjury(
  worker: BackgroundGameWorker,
  playType: string
): GameInjury[]                       // [] when worker.drawInjuries is not true or nothing happened

drawKickoffInjury(worker, kickoff: { isTouchback: boolean; returnYards: number }): GameInjury[]
```

Seed: `(seedOf(worker.gameId, worker.playCount, worker.seedVariation ?? 0) ^ salt) >>> 0`.
Effects: `worker.injuries`, the hurt player's `injury`, the starters and the `homeQB`, `awayQB`,
`homeRBs`, `awayRBs`, `homeWRs`, `awayWRs` lists chosen again (`skillGroupsOf`, shared with
`assignRosters`), `worker.rostersChanged = true`.
