# Quickstart: Kicks Show Their Highlight on the Field, with the Team's Logo

## 1. Component tests

```bash
yarn workspace @endzone/website run vitest run \
  game/components/liveGameUi/fieldVisualization/fieldVisualizationKicks.test.tsx \
  game/components/liveGameUi/highlightReplay
```

Expected:

- The owner's play (a made 19-yard field goal from 4th & goal at the opponent's 2, drawn with players, not decisive) shows "FG GOOD · 19 YDS".
- A 47-yard one shows "FG GOOD · 47 YDS".
- A punt shows its badge. A run shows no badge.
- A badge and a big-word line show the logo for a team with one, and the abbreviation for a team without.

## 2. Revert check

Two separate reverts:

- **Kick badge**: in `SketchBigWord`, stop drawing the badge. The field goal and punt badge tests fail with `Unable to find an element with the text: FG GOOD · 19 YDS`.
- **Logo**: make `TeamLine` render the abbreviation for every team part. The logo tests fail.

Restore each, and everything passes again.

## 3. In the browser (local stack, dev server already running; never start it)

1. Turn the `game` flag on (`CLAUDE.md`, Local Supabase) and sign in with the local account.
2. Start a live game and watch it at normal speed until a field goal.
3. Check that, as the ball goes through, the field (drawn with players) shows the badge "FG GOOD · N YDS".
4. Check that on a punt, the return badge shows ("<logo> RET n", or TOUCHBACK).
5. Check that on a big play, a touchdown or a sack, the badge or the big word's line shows the team's logo where the abbreviation was, in the light and dark themes.
6. Take screenshots at 1440 px and 390 px wide.
