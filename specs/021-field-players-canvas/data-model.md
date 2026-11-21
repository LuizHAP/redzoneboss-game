# Data Model: Players on the live field

No table changes. The sketch is part of the live play response, and through it of
`live_games.answer`, which already keeps the last answer.

## `PlaySketch` (`packages/shared/src/types/playSketch.ts`)

| Field       | Type                       | Notes                                                      |
| ----------- | -------------------------- | ---------------------------------------------------------- |
| `formation` | `SketchFormation`          | `shotgun`, `singleback`, `i_form`, `under_center`          |
| `alignment` | `SketchAlignment`          | `base`, `nickel`                                           |
| `players`   | `SketchPlayer[]`           | exactly 22: 11 with `side: 'offense'`, 11 `defense`        |
| `ball`      | `SketchKey[]`              | the ball's keyframes, starting at the ball's spot          |
| `air`       | `[number, number] \| null` | the moments the ball leaves and arrives on a pass          |
| `hotId`     | `string \| null`           | the player whose route the play used (receiver or carrier) |
| `named`     | `SketchNamed[]`            | the players the narration names, and from when to label    |
| `endT`      | `number`                   | the moment the play ends (the tackle, the incompletion)    |

## `SketchPlayer`

| Field      | Type                     | Notes                                  |
| ---------- | ------------------------ | -------------------------------------- |
| `id`       | `string`                 | the player's id                        |
| `number`   | `number`                 | jersey number                          |
| `name`     | `string`                 | first and last name                    |
| `position` | `string`                 | QB, WR, CB...                          |
| `overall`  | `number`                 | rating                                 |
| `side`     | `'offense' \| 'defense'` |                                        |
| `keys`     | `SketchKey[]`            | at least the line-up key at `t = 0`    |
| `route`    | `boolean`                | true when the path is drawn as a route |

## `SketchKey`

`[t, x, y]`: `t` from 0 to 1 (`SNAP_T` is the snap); `x` in yards from the offense's goal line, -10 to
110 (end zones included); `y` in yards from the offense's left sideline, 0 to 53.3.

## `SketchNamed`

`{ id: string; role: 'passer' | 'carrier' | 'receiver' | 'tackler' | 'sacker' | 'interceptor'; from: number }`.

## Rules

- The 22 ids are the starters of the two rosters; every `named.id` is one of them and equals the
  credited player of the outcome.
- The last ball key's `x` equals the line of scrimmage plus the play's yards (or the catch spot for
  an incomplete pass, which then keeps the line of scrimmage as the next spot).
- Keys are sorted by `t`; positions stay inside the field (-10 to 110, 0 to 53.3).
- The same game, snap and outcome always give the same sketch.

## Other changes

- `SimulationPlayer.number?: number` (shared), filled where the live rosters are built.
- `PlayResult.sketch?: PlaySketch | null` (league, not persisted).
- `LivePlayView.sketch: PlaySketch | null` and the website's `LivePlay.sketch`.
