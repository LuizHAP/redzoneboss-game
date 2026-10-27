# Contract: the advance and the shortcut

## `advanceSeasonWeek(db, request)` (`@endzone/league`)

`AdvanceSeasonWeekRequest` gains `weekPlayer?: WeekGamePlayer`.

- Given, and the week is a playoff week with no game of it `in_progress` with a live game row: before
  `revealWeekToEnd`, decide the week's `scheduled` games with it and save them
  (`decideRoundGames`). Everything after is today's advance.
- Not given (Express): today's behavior.
- `revealWeekToEnd` locks the season row before revealing (R9).

## `advanceWeek({ week, via? })` (site action)

- `via: 'card' | 'simulate_rest' | 'watch'`, default `'card'`; sent as `week_advanced.via`.
- Passes `liveGameFacade().weekGamePlayer` to `advanceSeasonWeek`.

## The Central's advance flow

`runAdvanceWeekFlow` sends to `simulateRemainingGames` only the week's games with
`playoffRound === null`; a playoff week's scheduled games are decided by the advance.

## `useSimulateRest` (the shortcut)

```text
week ← season's current week
loop:
  progress "Playing the <round of week>..."
  result ← advanceWeek({ week, via: 'simulate_rest' })
  not ok → stop: failure shown, "Try again" restarts the loop from the season's current week
  transition = season_completed → refresh the Central, done
  week ← result.currentWeek
```

- A ref guards re-entry (two presses in one render), as `useAdvanceToNextWeek` does.
- Refusals that mean "already closed" (a second tab moved on) are handled by refreshing the Central
  and stopping, not shown as failures.
