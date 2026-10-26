# Contract: Analytics (constitution VI)

All new events are server events, sent with `captureServerEvent` after the response, with the
account id and `is_admin`, `invited`, `team_id` as RED-93 set up. One entry each in
`eventProperties.ts` (`ServerEventProperties`) and `eventCatalog.ts`.

## Events

| Event              | Properties                                                                                                                                              | Fired by                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `playoffs_started` | `year: number`, `seed: number \| null` (the player's seed, null when out)                                                                               | `advanceWeek` when `transition = 'playoffs_started'`          |
| `season_completed` | `year: number`, `champion_team: string` (abbreviation), `finish: 'champion' \| 'super_bowl' \| 'conference' \| 'divisional' \| 'wild_card' \| 'missed'` | `advanceWeek` when `transition = 'season_completed'`          |
| `season_started`   | `year: number`, `season_number: number` (2 = the career's second season)                                                                                | `startNextSeason` when it opened the season (not on a repeat) |
| `game_finished`    | existing properties + `playoff_round: PlayoffRound \| null`                                                                                             | unchanged (`playSnap`, `finishGame`)                          |

`finish` names the round the player's team lost in (`super_bowl` = lost the Super Bowl).

Catalog descriptions (English, as the existing ones; chart names stay pt-BR like the dashboards'):

- `playoffs_started`: "The regular season ended and the playoffs began, with the player's seed or
  none when the team missed them"
- `season_completed`: "The Super Bowl ended a season, with the champion and how far the player's
  team went"
- `season_started`: "The player opened a new season after the offseason"

## Charts (`packages/website/lib/analytics/dashboards/`)

| Dashboard                             | Chart key                   | Name                              | Query                                                                                       |
| ------------------------------------- | --------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| Engagement (`engagementDashboard.ts`) | `seasons_completed_started` | Temporadas terminadas e começadas | `trendsChart`, weekly counts of `season_completed` and `season_started`                     |
| Retention (`retentionDashboard.ts`)   | `season_funnel`             | Chegam ao fim da temporada        | `funnelChart`: `game_finished` → `playoffs_started` → `season_completed` → `season_started` |

`catalogCoverage.test.ts` then passes with every new event on a chart. `/finish-issue` runs
`/sync-dashboards` after the merge.

## Tests

- `advanceWeek.test.ts`: closing the last regular week sends `playoffs_started` with the seed (and
  `null` for a team out); closing the Super Bowl sends `season_completed` with the champion and the
  finish; an ordinary week sends neither.
- `startNextSeason.test.ts`: the first call sends `season_started` with `season_number: 2`; a repeat
  sends nothing.
- `game_finished` carries `playoff_round` for a playoff game and `null` otherwise.

## Feature keys

The spec's Measurement section says no new feature; the build adds one, `central.bracket`, because
every link on a Central block reports `feature_used` and the Playoff Picture and the season's
honors link to the bracket. It sits on the existing "Partes do jogo usadas" chart with the others.
