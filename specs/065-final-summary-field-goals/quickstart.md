# Quickstart: The Final Summary Counts Every Field Goal of the Game

## 1. Tests

```bash
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngine.test.ts game/lib/gamePlay/executePlayAsync.test.ts
yarn workspace @endzone/backend run test src/services/stats/teamGameStatsCalculator.test.ts
```

All of them pass. With D1 reverted, the "Sim to End" test reads 0/0 for the team that kicked its
field goals on the server.

## 2. Gates

`yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`,
`yarn build`.

## 3. In the game (owner's stack on this branch, with the owner's ok)

Open the week's game, play a few drives, and press "Sim to End". The summary's field goals, yards,
turnovers and punts match the game's plays:

```sql
select t.abbreviation, count(*) filter (where play_type = 'field_goal') attempts,
  count(*) filter (where play_type = 'field_goal' and result = 'field_goal') made,
  count(*) filter (where play_type = 'punt') punts
from plays p join teams t on t.id = p.team_id where game_id = '<game id>' group by 1;
```

Reload the page: the reopened summary shows the same numbers.
