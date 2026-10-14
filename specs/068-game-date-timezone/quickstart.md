# Quickstart: A Game's Date Reads the Same Day in Every Time Zone

## Tests

From `packages/website`:

```bash
npx vitest run --project game game/lib/career/gameDateLabel.test.ts \
  game/components/schedule/gameCard.test.tsx \
  game/components/standings/gameRecords.test.tsx \
  game/components/standings/teamComparison.test.tsx
```

Expected: every test passes, and each place's test failed on the code before its fix (see
`tasks.md`). Run it once more with `TZ=UTC` in front, as on CI: still green.

## Gates

From the repository root: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
`yarn prettier --check .` and `yarn build`, each exiting 0.

## In the running game (with the owner's ok)

The owner's stack runs from this worktree. The check is headless with `playwright-cli`, signed in
with the local account from `.env.development.local`, in the machine's zone (BRT) or with the
browser's zone emulated to `America/Sao_Paulo`.

1. The Central's week card reads the current week's date, for example "Mon Oct 5" for week 5.
2. The schedule's card for the same game reads "Mon Oct 5", with no time.
3. The standings' Games tab lists a game of that week as "Mon Oct 5".
4. The Compare tab, for two teams that have played each other, lists their game in the same format
   ("Mon Sep 14"), on the day the schedule shows for that week.
