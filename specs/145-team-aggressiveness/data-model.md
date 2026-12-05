# Data Model: Team Aggressiveness

No table or column changes. Nothing here needs a migration. All names are code names; the screen's Portuguese is in [contracts/pauseMenuUi.md](./contracts/pauseMenuUi.md).

## Level

`'conservative' | 'balanced' | 'aggressive'`, in `packages/league/src/services/teamAggressiveness/types.ts` as `AggressivenessLevel`. Worked as an index `0 | 1 | 2` inside the function only.

## Coach's choice

`CoachChoice = 'auto' | AggressivenessLevel`. Only the three levels are stored.

- Lives in `live_games.situation` (jsonb), validated by `situationSchema` in `liveGameStore/situationSchema.ts`:

  ```ts
  coachLevels: z.object({ home: level.optional(), away: level.optional() }).optional();
  ```

- The key is absent until a coach fixes a level. `auto` removes the side's key; an empty map is not written (as `seedVariation` and `injuries` are left out when empty).
- Copied by `applySituation` to `worker.coachLevels` and written back by `toSituation`.
- Lifetime: the game. It goes with the game row; nothing is cleaned up.
- A live game saved before this release has no key: every team is on automático (spec, Edge Cases).

## Team profile (worked out, never stored)

`startingLevel(roster?: SimulationTeamRoster): 0 | 1 | 2`. Inputs from the roster: the starters' ids in `starters.offense` (`qb`, `rb1`, `wr1`, `wr2`, `lt`, `lg`, `c`, `rg`, `rt`) and `starters.defense`, resolved in `players` to `overallRating`. A missing roster or starter gives `1` (balanced).

## Automatic level (pure)

`automaticLevel({ roster, scoreDiff, quarter, timeRemaining }): AggressivenessLevel`

- `scoreDiff`: the team's points minus the opponent's.
- `quarter`: capped at 5 (overtime); `timeRemaining` in seconds of the quarter or overtime period.
- `shift = scoreClockShift({ scoreDiff, quarter, timeRemaining })` in `-2..2` (tables in research D3 and D6).
- Result `clamp(startingLevel(roster) + shift, 0, 2)` as a level.

## Level in force

`levelInForce(worker, side): AggressivenessLevel` is `worker.coachLevels?.[side]` when present, else `automaticLevel(...)` read from the worker's rosters, score and clock. The worker's `aggressivenessOff` is checked by the caller (`chooseBackgroundPlay`), which then passes no level.

## Level view

```ts
interface TeamLevelView {
  level: AggressivenessLevel;
  fixed: boolean;
}
interface GameLevelsView {
  home: TeamLevelView;
  away: TeamLevelView;
}
```

`gameLevelsView(worker): GameLevelsView` is `fixed: true` exactly when `coachLevels[side]` is set. It is the level the next snap would use.

## Changed types

| Type                         | Change                                                                 | Where                                          |
| ---------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| `Situation` (zod)            | `coachLevels?` as above                                                | `liveGameStore/situationSchema.ts`             |
| `BackgroundGameWorker`       | `coachLevels?`, `aggressivenessOff?: boolean`                          | `backgroundGameSimulation/types.ts`            |
| `LiveGameStateView`          | `aggressiveness: GameLevelsView`                                       | same                                           |
| `LivePlayView`               | `aggressiveness: AggressivenessLevel`, the offense's level at the snap | same                                           |
| `ServerGameState` (client)   | `aggressiveness?: GameLevelsView`                                      | `game/lib/gamePlay/serverGameState.ts`         |
| `BackendPlayResult` `played` | `aggressiveness: GameLevelsView \| null`                               | `game/lib/gamePlay/executeBackendPlay.ts`      |
| `GameLiveState` (client)     | `aggressiveness: GameLevelsView \| null`, initial `null`               | `game/lib/gamePlay/types.ts`, `engineState.ts` |
| `play_called` (event)        | `aggressiveness: AggressivenessLevel`                                  | `lib/analytics/eventProperties.ts`             |

## Server action

`setAggressiveness({ gameId, choice, snap? })` answers `{ aggressiveness: GameLevelsView, appliesFromNextPlay: boolean }`. See [contracts/setAggressivenessAction.md](./contracts/setAggressivenessAction.md).

## Client state

- `aggressiveness: GameLevelsView | null` in the live slice. Set from each played snap, a reopened or caught-up game, and the choice action's answer. `null` until the first server answer (nothing is drawn).
- `useAggressivenessChoice` keeps `pending: AggressivenessChoice | null`, `error: string | null`, `startsNextPlay: boolean`, and a request counter. None of it is engine state.
- `useLevelNotice` keeps `notice: { team: 'home' | 'away'; level: AggressivenessLevel; fixed: boolean; key: number } | null` and the previous levels. Cleared by a 5-second timer.

## State transitions of a choice

```text
menu opens        -> shows the levels from state (nothing pending)
coach picks X     -> pending = X, request n sent
server accepts    -> state.aggressiveness = answer, pending = null, one event, note if appliesFromNextPlay
server refuses    -> pending = null, error shown, state unchanged
a later request   -> only the answer of the latest request is applied
next played snap  -> state.aggressiveness replaced by the snap's levels (notice if a level changed)
game ends         -> choice goes away with the game
```

## Validation

- `choice`: one of `'auto' | 'conservative' | 'balanced' | 'aggressive'`; anything else is `invalid_input`.
- `snap`: optional non-negative integer, as in `playSnap`.
- The side is never an input; it is the signed-in player's side of the game.
