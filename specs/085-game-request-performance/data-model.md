# Data Model: The Live Game Keeps Pace for Many Players at Once

## Changed: `live_games`

| Column    | Type  | Rules                                                                                                                                    |
| --------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `rosters` | jsonb | nullable; written once at the opening kickoff: both teams' engine rosters, the worker's player lists, names and OVRs, both abbreviations |

- Read with the situation on every snap; never written again during the game.
- Null for a game in progress before the change: that game rebuilds its rosters as today.
- Goes with the game (the table's cascade); dropped with the live row when the game ends, as today.

## New: the action timing line (log, not a table)

One JSON line per game action, written when it answers:

| Field     | Meaning                                                           |
| --------- | ----------------------------------------------------------------- |
| `action`  | the Server Action's name (`playSnap`, `kickoff`, `finishGame`, …) |
| `ms`      | the server's time from the action's start to its answer           |
| `queries` | the database queries it made                                      |
| `outcome` | `ok`, the refusal's code, or `failed`                             |

Prefixed `[game-action]` so `vercel logs` can be filtered; no player id, no game id beyond what the
request path already shows.
