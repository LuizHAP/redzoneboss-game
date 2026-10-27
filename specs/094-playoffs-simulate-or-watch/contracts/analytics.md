# Contract: analytics

## Events

| Event                        | Side    | Properties                                                                                                                                                                                                                                           | Sent by                                                                                                    |
| ---------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `week_advanced` (changed)    | server  | `week: number`, `via: 'card' \| 'simulate_rest' \| 'watch'`, `playoff: boolean` (the week closed was a playoff round), `out_of_playoffs: boolean \| null` (the team has no seed or a finish other than champion after the advance; null when unread) | `advanceWeek` and `watchRound`, every advance                                                              |
| `playoff_watch_opened` (new) | server  | `view: 'round' \| 'game'`, `playoff_round: PlayoffRound`, `game_id: string \| null`, `joined: 'kickoff' \| 'in_progress' \| 'final'`                                                                                                                 | `watchRound`; the one-game watch page                                                                      |
| `playoff_watch_ended` (new)  | server  | `view: 'round' \| 'game'`, `playoff_round: PlayoffRound`, `game_id: string \| null`, `ended_by: 'watched' \| 'skipped_to_end'`                                                                                                                       | the tick, the snap or the round's "to end" that revealed the last final; `skipped_to_end` only for a round |
| `feature_used` (new entries) | browser | `central.simulate_rest`, `central.watch_games`                                                                                                                                                                                                       | the card's buttons                                                                                         |

`playoffs_started` and `season_completed` are unchanged and still sent once, by the advance whose
transition triggers them, whatever the `via`.

## Dashboards (`engagementDashboard.ts`)

- **Como quem está fora termina os playoffs**: `week_advanced` with `playoff = true` and
  `out_of_playoffs = true`, by `via`, pie.
- **Rodadas de playoff assistidas**: `playoff_watch_opened` as two series, `view = round` and
  `view = game`, by `playoff_round`, bars.
- **Como as rodadas assistidas terminam**: `playoff_watch_ended` with `view = round`, by `ended_by`,
  pie.

A trends series can filter on event properties (`TrendSeries.properties`, exact values).

`catalogCoverage.test.ts` must pass: every new event is on a chart.
