# Quickstart: A Finished Game's Box Score Counts First Downs, Third Downs, Time of Possession and Possessions

## Tests

From `packages/backend`:

```bash
npx vitest run src/services/stats/driveStatsFromPlays.test.ts \
  src/services/gameFinalization/boxScoreMatchesGame.integration.test.ts
```

Expected: every test passes, and each failed on the code before its change (see `tasks.md`).

## Gates

From the repository root: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
`yarn prettier --check .` and `yarn build`, each exiting 0.

## In the running game (with the owner's ok)

The owner's stack runs from this worktree. The check is headless with `playwright-cli`, signed in
with the local account from `.env.development.local`. The owner allows a local `yarn db:reset` if a
check needs a fresh season; say so before running it.

1. Open the current week's game and press "Sim to End": the summary's first downs and possessions
   are not 0.
2. In the local database, the game's two `team_game_stats` rows hold first downs, third downs, time of
   possession and possessions, and the summary showed the same first downs and possessions.
3. Reopen the finished game: its "Game Final" reads the same numbers (never reload it before Final,
   RED-71).
