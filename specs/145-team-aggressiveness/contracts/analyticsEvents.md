# Contract: analytics (constitution VI)

Typed in `packages/website/lib/analytics/eventProperties.ts`, described in `eventCatalog.ts`, sent only through `trackEvent` (browser) or `captureServerEvent` (server). `catalogCoverage.test.ts` must pass.

## Events

### `live_aggressiveness_changed` (browser, `trackEvent`)

Sent once when `setAggressiveness` answers `ok`, never for a refusal.

| Property     | Type                                                     | Meaning                                                        |
| ------------ | -------------------------------------------------------- | -------------------------------------------------------------- |
| `from`       | `'auto' \| 'conservative' \| 'balanced' \| 'aggressive'` | the coach's choice before                                      |
| `to`         | same                                                     | the coach's choice after                                       |
| `mode`       | `'manual' \| 'automatic'`                                | `manual` when a level was fixed, `automatic` when back to auto |
| `level`      | `'conservative' \| 'balanced' \| 'aggressive'`           | the player's team's level in force after the change            |
| `quarter`    | `number`                                                 | the game's quarter (5 for overtime)                            |
| `score_diff` | `number`                                                 | the player's team's points minus the opponent's, at that time  |

Catalog description: "The coach fixed the team's aggressiveness in a live game, or went back to automatic".

### `live_pause_menu_opened` (browser, `trackEvent`)

Sent once each time the menu goes from closed to open.

| Property  | Type                                 | Meaning                                                                  |
| --------- | ------------------------------------ | ------------------------------------------------------------------------ |
| `trigger` | `'esc' \| 'fourth_down' \| 'button'` | the ESC key, the menu opening by itself on a 4th-down prompt, the button |

Catalog description: "The player opened the live game's pause menu".

### `play_called` (server, exists)

Gains `aggressiveness: 'conservative' | 'balanced' | 'aggressive'`, the level the offense played at on that play (`LivePlayView.aggressiveness`). Sent as today: once per play of the player's own live game, never for a replay. Every test that reads `play_called` (`playCalled.test.ts`) expects the new property.

No event for a level that changes by itself: `play_called` carries the level per play.

## Features

None new. `live.pause_menu_tab` keeps counting tab picks (the menu's tab buttons still send it).

## Charts (`lib/analytics/dashboards/aggressivenessCharts.ts`, spread into `ENGAGEMENT_DASHBOARD`)

All three in Portuguese like the rest of the dashboard.

| Key                                 | Name                                 | Query                                                                |
| ----------------------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| `live_pause_menu_opened_by_trigger` | Menu de pausa abertos                | `live_pause_menu_opened` per day, breakdown `trigger`                |
| `coach_aggressiveness_choices`      | Agressividade escolhida pelo técnico | `live_aggressiveness_changed`, math `dau`, breakdown `to`, bar value |
| `plays_by_aggressiveness`           | Jogadas por nível de agressividade   | `play_called`, breakdown `aggressiveness`, pie                       |

## Reading the effect

The share of live games where the coach fixes a level at least once (`live_aggressiveness_changed` against `game_started`), and whether coaches who fix a level finish more often. With a closed beta's few accounts it is a direction, not a proof.

## After the merge

`/finish-issue` runs `/sync-dashboards`, since the merge changes the analytics.
