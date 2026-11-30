# Contract: Injury Rows and Reads (league package)

What is written, when, and what reads it. All writes run in the caller's transaction. Paths are under
`packages/league/src/`.

## Writes

```ts
// services/injury/recordGameInjuries.ts
recordGameInjuries(
  tx: Database,
  game: { id: string; seasonId: string; week: number },
  injuries: GameInjury[]
): Promise<{ written: number }>
```

- Reads the career of the season; writes nothing for a season with no career.
- One row per injury, `weeks_left = weeks_out`, `counted_week = game.week`, `status = 'open'`,
  `season_ending = (weeks === null)`; `onConflictDoNothing` on `(game_id, player_id)`.
- Callers: `flushSnapSink` (a `complete` write now carries `injuries`), `revealWeekGames` (from the
  `isFinal` row's `injuries`), `saveSimulationResultIn` (from `result.injuries`).

```ts
// services/injury/closeWeekInjuries.ts
closeWeekInjuries(tx, careerId: string, week: number): Promise<{ counted: number; healed: number }>
```

- One `UPDATE ... WHERE career_id = $1 AND status = 'open' AND season_ending = false AND week < $2 AND counted_week < $2`.
- `weeks_left = weeks_left - 1`, `counted_week = $2`, `status = 'healed'` when it reaches 0.
- Idempotent: a second call for the same week matches no row. Called in `advanceSeasonWeek` after
  `generateWeekNews`, only when the season has a career.

```ts
// services/injury/healCareerInjuries.ts
healCareerInjuries(tx, careerId: string): Promise<{ healed: number }>   // every open row -> healed
```

Called in `runOffseason` after `openNextSeason`.

```ts
// services/injury/placeOnInjuredReserve.ts  (used by the roster service)
markInjuredReserve(tx, careerId: string, playerId: string, week: number): Promise<void>  // sets ir_week once
```

## Reads (`repositories/injury/injuryRows.ts`)

```ts
openInjuredPlayerIds(db, careerId: string): Promise<Set<string>>
openInjuriesOfTeam(db, careerId: string, teamId: string, current: { seasonId: string; week: number }): Promise<OpenInjury[]>
openInjuryOfPlayer(db, careerId: string, playerId: string, current: { seasonId: string; week: number }): Promise<OpenInjury | null>
seasonInjuryOfPlayer(db, careerId: string, playerId: string, current): Promise<OpenInjury | null>   // open, or healed and on IR; the roster service's IR rules
weekInjuries(db, seasonId: string, week: number): Promise<WeekInjury[]>
```

## Loads that now leave the hurt out (FR-006)

| Function                                          | File                                                           |
| ------------------------------------------------- | -------------------------------------------------------------- |
| `loadWeekRosters(db, seasonId, teamIds?)`         | `services/backgroundGameSimulation/weekRosters/weekRosters.ts` |
| `prepareTeamRoster(db, teamId, scope)`            | `services/instantGame/prepareTeamRoster.ts`                    |
| `loadPlayers(db, scope, teamId)` (adds `injured`) | `services/hub/hubSnapshotService.ts`                           |

A scope with `careerId` null reads no injury.

## Decided plays

`NewDecidedPlay.injuries?: GameInjury[]` is set by `decideGame` on the `isFinal` row from
`worker.injuries`. `revealWeekGames` passes `last.injuries` to `recordGameInjuries` right after
`finalizeGame` for each game revealed to its end.

## Guarantees

- Two finalizations of one game write its injuries once.
- Two closes of one week take one week off.
- An injury of week W is not counted by the close of W, only by the closes after it.
- No injury survives into the next season (`healCareerInjuries`).
- A trade or release leaves the row as it is.
