# Data model: Week recap after advancing

Nothing is stored. The recap is computed from the season's saved games and `team_stats` when the
Central loads with `?recap=N`.

## HubWeekRecap (shared type, `packages/shared/src/types/hub.ts`)

| Field          | Type                        | Meaning                                                         |
| -------------- | --------------------------- | --------------------------------------------------------------- |
| `week`         | number                      | The closed week (a playoff round's week number in the playoffs) |
| `playoffRound` | `PlayoffRound \| null`      | The round, or `null` in the regular season                      |
| `teamGame`     | `HubGame \| null`           | The player's team's game of that week                           |
| `offReason`    | `HubRecapOffReason \| null` | Why the team had no game; `null` when `teamGame` is set         |
| `games`        | `HubGame[]`                 | Every other game of that week, in the Central's week order      |

`HubRecapOffReason = 'bye' | 'firstRoundBye' | 'eliminated' | 'outOfPlayoffs'` (research D3).

Invariants:

- exactly one of `teamGame` and `offReason` is set;
- `games` never holds `teamGame`;
- every game keeps its saved status and score (a game not final shows as such, never as a final).

## HubSnapshot (changed)

Gains `recap: HubWeekRecap | null`: `null` unless the page asked for a week that passes research
D2.

## Inputs (changed signatures)

- `loadHubSnapshot(db, teamId, careerSeasonId?, recapWeek?)`
- `HubSnapshotInput.recapWeek?: number`
- `getHub(player, recapWeek?)`
- `buildWeekRecap({ week, teamId, games, season, playoff })` → `HubWeekRecap | null`, where `games`
  are the season's `HubGame`s, `season` carries `status`, `totalWeeks` and the displayed week, and
  `playoff` is the team's `{ seed, finish }`.
