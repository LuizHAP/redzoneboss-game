# Data Model: The Live Game as a Broadcast

No server or database change. These are the website's own shapes, read from what the browser already
has.

## `FieldHighlight.caption` (`lib/gamePlay/types.ts`)

| Field         | Meaning                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `description` | the play's description as the server wrote it                               |
| `offense`     | `'home' \| 'away'`, the team that ran the play (the kicking team on a kick) |

Set on every replay built from a play or a follow-up; none on a quarter's end, which keeps the
previous caption on screen.

## Play-by-play row (`lib/gamePlay/playRow.ts`)

| Field         | From the log event                                                                   |
| ------------- | ------------------------------------------------------------------------------------ |
| `clock`       | `time` without its quarter and team: "14:37"                                         |
| `situation`   | a snap: "1ST & 10 · ATL 27"; a follow-up: "KICKOFF", "EXTRA POINT", "2-PT TRY"       |
| `tag`         | "+9", "−7", "INC", "TD", "FG", "NO GOOD", "XP", "INT", "FUM", "PUNT", "TB", "RET 30" |
| `tone`        | `highlight` (amber), `loss` (red), `plain`                                           |
| `team`        | `'home' \| 'away' \| null`, for the bar's color                                      |
| `description` | `description`                                                                        |

## Drive (`lib/gamePlay/currentDrive.ts`)

| Field     | Rule                                                                  |
| --------- | --------------------------------------------------------------------- |
| `team`    | the team with the ball now                                            |
| `plays`   | its snaps since the ball last changed hands, punts and kicks excluded |
| `yards`   | the sum of those snaps' yards                                         |
| `seconds` | game time from the drive's first snap to now                          |

State: starts at 0 / 0 / 0:00 when the ball changes hands (a kickoff, a punt, a turnover, a score).

## Game progress (`lib/gamePlay/gameProgress.ts`)

`((quarter − 1) × 900 + 900 − secondsLeft) / 3600`, clamped to 0–1; 1 in overtime and when the game is
over.
