# Contract: Restarting a Game and Reading a Finished One

## `POST /api/schedule/game/:gameId/reset`

The game page calls it only for a game in progress. Results by the game's status:

| Game's status            | Answer                                                         | What changes                                                                                                                                  |
| ------------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `in_progress`            | 200 `{ success: true, data: { gameId, status: 'scheduled' } }` | The row goes back to scheduled at 0 x 0 with no plays or box score, and the server forgets the live game. The next kickoff starts a new game. |
| `scheduled`, `postponed` | 200, as above                                                  | The same; nothing was played.                                                                                                                 |
| `completed`              | 409, error message `A finished game cannot be restarted`       | Nothing: the game, plays, box score, standings and player stats stay.                                                                         |
| no such game             | 200, as today                                                  | Nothing.                                                                                                                                      |

The restart runs under the game's lock, after any play or kickoff of that game still in flight.

## `GET /api/games/:gameId/details`

The response keeps every field it has today and adds `boxScore`:

```ts
boxScore: {
  home: GameBoxScoreTeam;
  away: GameBoxScoreTeam;
} | null; // null when the game has no stored box score (not finished, or finished before box scores existed)

interface GameBoxScoreTeam {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  turnovers: number;
  firstDowns: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  possessions: number;
  punts: number; // counted from the game's plays
}
```

The page reads it only for a finished game. It lays each team's box score over that team's
starting stats, so the summary shows the stored numbers.
