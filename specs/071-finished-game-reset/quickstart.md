# Quickstart: A Finished Game Stays Finished, and a Reset Game Starts Clean

## 1. Tests

```bash
yarn workspace @endzone/backend run test src/services/gameReset src/services/gameBoxScore src/services/backgroundGameSimulation/__tests__/restartLiveGame.integration.test.ts
yarn workspace @endzone/website run test game/lib/gamePlay/engineActions.test.ts game/lib/gamePlay/finishedGame.test.ts game/hooks/useLiveGameBroadcast/usePostGameAdvance.test.ts game/components/liveGameUi/gameFinalModal
```

All of them pass. With each fix reverted, its test fails with the bug's symptom:

- the finished game resets with a 200;
- the kickoff after a restart answers `Game has already kicked off`;
- the page sends `POST /reset` for a finished game;
- the summary's button advances the week.

## 2. Gates

Run `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and
`yarn build`.

## 3. In the game (owner's stack on this branch, with the owner's ok)

1. Open the week's game from the Central and play it to the final whistle (fast speed or
   "Simulate instantly"). Note the score, and the two teams' records in the standings.
2. Reload the game page.
   - It opens on "Game Final" with the same score and the teams' stats, with no coin toss.
   - The button reads "Back to Central" and lands on the Central without advancing the week.
   - The standings show the same records.
3. Open a game of the next week, leave it in the 1st quarter, and come back by "Resume".
   - The game restarts from the coin toss and the kickoff is accepted.
   - The plays go on without restarting the backend.

Check the standings and the restart in the database:

```sql
select t.abbreviation, s.wins, s.losses, s.ties from team_stats s join teams t on t.id = s.team_id
where s.season_id = 'season-2026' and t.abbreviation in ('<home>', '<away>');
select status, home_score, away_score, (select count(*) from plays p where p.game_id = g.id) as plays
from games g where id = '<game id>';
```
