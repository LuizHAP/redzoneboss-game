# Quickstart: The Play-by-Play Shows Where Each Play Started, on the Right Side

## 1. Tests

```bash
yarn workspace @endzone/website run test game/lib/gamePlay/executeBackendPlay.test.ts game/components/liveGameUi/playByPlayCommentary.test.tsx
```

All pass; with each fix reverted, its test fails with the spot after the play or the home team's
name on the away team's side.

## 2. Gates

`yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`,
`yarn build`.

## 3. In the game (owner's stack on this branch, with the owner's ok)

Play a few drives of a live game and open the play-by-play (pause): every row's spot matches the
play's line in the database, the away team's plays on its own side read "Own", and a punt row shows
the spot of the punt.

```sql
select sequence, down, distance, yard_line, play_type, left(description, 40) from plays
where game_id = '<game id>' order by sequence desc limit 20;
```
