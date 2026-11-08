# Data model: Game details on the Central

No table changes. `HubGame` in `packages/shared/src/types/hub.ts` gains three fields:

| Field     | Type                                                    | Source                                                                 |
| --------- | ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `kickoff` | `{ date: string; time: string }`                        | `scheduled_date` plus the game's slot among its week's games           |
| `live`    | `{ quarter: number \| 'OT'; clock: string } \| null`    | `games.quarter`, `games.time_remaining` while `status = 'in_progress'` |
| `matchup` | `{ division: string \| null; stadium: string \| null }` | the two teams' conference and division, the home team's stadium        |

Rules:

- `kickoff` is always present, for every game of every season.
- `live` is null unless the game is in progress and its quarter is at least 1.
- `matchup.division` is "<conference> <division>" only when both teams share both.
- `matchup.stadium` is null when the home team has none.
