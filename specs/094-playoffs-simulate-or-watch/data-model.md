# Data Model: Playoffs without your team

No table or column changes. The feature uses existing rows in new ways.

## Stored

| Table           | Use here                                                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `games`         | A playoff game without the player's team goes `scheduled` → `in_progress` when decided (by the advance or `watchRound`) → `completed` when its final is revealed. `home_score`, `away_score`, `quarter`, `time_remaining` follow the last revealed play.                    |
| `decided_plays` | Every play of a decided game, written once (`ordinal`, `elapsed_start`, `row`, scores, clock, `is_final`, `highlight`). `revealed` turns true when copied to `plays`. The round clock is the latest revealed `elapsed_start`; an opened game reads its next unrevealed row. |
| `plays`         | The revealed plays: the play-by-play a watched game shows, and what its stats come from at finalization. Removed for other teams' games when the week advances (`removeOtherGamesPlays`), as today.                                                                         |
| `seasons`       | The row is locked `for update` by every reveal of a week without a live game (watch actions, `revealWeekToEnd`) and by the advance.                                                                                                                                         |
| `team_stats`    | `playoff_seed` and `playoff_finish` say whether the team is out (R4).                                                                                                                                                                                                       |

### States of a playoff game without the player's team

```text
scheduled ──decide (advance or watchRound)──▶ in_progress (decided, partly revealed)
in_progress ──reveal of its final (a watch tick or snap, a "to end", the advance)──▶ completed (finalized once)
```

A game never goes back: `saveDecidedPlays` only moves `scheduled` games, so a second decision of
the same week keeps the first one's rows.

## Transient (types)

- **`HubWeekCard.playoffChoices`** (`@endzone/shared/types/hub`): optional,
  `{ simulateRest: boolean; watch: boolean }`, present only when the team has a choice. Rules in
  [contracts/weekCard.md](contracts/weekCard.md).
- **`WatchedRound`** (`@endzone/league/services/watchGame/types`): what the round actions answer;
  shape in [contracts/watchActions.md](contracts/watchActions.md). The round clock `revealedUntil`
  is not stored: it is the latest revealed `elapsed_start` of the week + 1.
- **`WatchedPlays`** (`@endzone/league/services/watchGame/types`): what `watchSnap` answers for one
  opened game, in the live `playSnap` answer's shape: `play` and `followUps` (the decided rows of
  one snap, those sharing an `elapsed_start`), `gameState` and `nextDown` after them, `week` (the
  round's other games), `nextSnap` (the next decided play, used as the snap number; `null` after
  the final) and `endedNow`.
- **`WatchGamePage`** (`game/server/data/games/types`): one game's page, the live game page's shape
  with `userTeamId: null`, plus `playoffRound`, `totalWeeks` and `simulateRest`.
