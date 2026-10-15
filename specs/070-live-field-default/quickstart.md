# Quickstart: The Live Field Shows by Default, and the Game Remembers the Coach's Choice

## Tests

From `packages/website`:

```bash
npx vitest run --project game game/components/liveGameUi/liveGameBroadcast.test.tsx \
  game/hooks/useLiveGameBroadcast/liveFieldPreference.test.ts
```

Expected: every test passes, and each failed on the code before its change (see `tasks.md`).

## Gates

From the repository root: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
`yarn prettier --check .` and `yarn build`, each exiting 0.

## In the running game (with the owner's ok)

The owner's stack runs from this worktree. The check is headless with `playwright-cli`, signed in
with the local account from `.env.development.local`, in a fresh browser profile. A game page needs
a game of the current week. Opening a game page again restarts a game in progress (local data
only), so use a game the check may restart; never reopen a game page after Final (RED-71).

1. Open the live game: after the kickoff, the field shows and the bar's button reads "Hide field".
2. Hide it, open the page again: it stays hidden and the button reads "Show field".
3. Show it, open the page again: it shows.
