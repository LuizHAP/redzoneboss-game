# Quickstart: The Game Shows Its Own Name, Never "Endzone"

## Tests

From `packages/website`:

```bash
npx vitest run --project game game/noOldGameName.test.ts \
  game/components/liveGameUi/broadcastHeader/broadcastHeader.test.tsx \
  game/components/liveGameUi/fieldVisualization.test.tsx
```

Expected: every test passes, and each failed on the code before its change (see `tasks.md`).

## Gates

From the repository root: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
`yarn prettier --check .` and `yarn build`, each exiting 0.

## In the running game (with the owner's ok)

The owner's stack runs from this worktree. The check is headless with `playwright-cli`, signed in
with the local account from `.env.development.local`. A game page needs a game of the current week
(the local season's week 5, ATL x GB, is in progress); never reload a game page after Final (RED-71).

1. The live game's bar reads "REDZONE BOSS LIVE", in the dark and the light theme.
2. With the field shown, the line under "Ball at …" reads "(N yards to end zone)".
3. No text on the live page contains "endzone" (`document.body.innerText`).
