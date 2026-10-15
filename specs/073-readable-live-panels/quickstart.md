# Quickstart: The Pause Statistics, the Week Ticker and the Linescore Read in Both Themes

## Tests

From `packages/website`:

```bash
npx vitest run --project game game/components/liveGameUi/playerStatsPanel.test.tsx \
  game/components/liveGameUi/weekScoreboard/weekScoreboard.test.tsx \
  game/components/liveGameUi/scoreDisplay.test.tsx
```

Expected: every test passes, and the seven new ones failed on the code before the fix.

## Gates

From the repository root: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
`yarn prettier --check .` and `yarn build`, each exiting 0.

## In the running game (with the owner's ok)

The owner's stack runs from this worktree. The check is headless with `playwright-cli`, signed in
with the local account from `.env.development.local`, in the light and the dark theme
(`set-color-scheme`). A game of the current week must be in progress; opening it again restarts it
(local data only). Never press "Continue to Next Week" without the owner's ok.

1. The week ticker: for a few rows, the computed text color against the bar's and the middle cell's
   background reaches 4.5:1 or more, in both themes.
2. The linescore: both totals are red, in both themes.
3. Pause the game, open Statistics: in the light theme the Team rows' values and the Passing tab's
   title and values are dark on the white card.
