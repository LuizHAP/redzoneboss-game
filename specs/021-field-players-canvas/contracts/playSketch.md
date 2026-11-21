# Contract: the play sketch on the live play

## Live play response

`LivePlayView` (league) and `LivePlay` (website) gain one field:

| Field    | Type                 | When                                                                                                                                                                           |
| -------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sketch` | `PlaySketch \| null` | set for run, pass, screen, draw, play action and sneak snaps (sacks and interceptions included); null for every other play, a watched game and a reopened game's earlier plays |

Follow-up plays (`FollowUpPlayView`: tries and kickoffs) carry no sketch. The rest of the response
does not change; a client that ignores `sketch` behaves as today.

## Guarantees the browser relies on

- `sketch.players` has 22 entries with distinct ids, 11 per side, each with at least one key at
  `t = 0`.
- The ball's last key matches the play's `path` end spot and the play's `yardsGained`.
- Every `named` entry is the player the narration (`description`) names in that role.
- Coordinates are offense-relative (see data-model.md); the browser flips them with
  `attacksRight(offense === 'home', quarter)`, as the play path does.
- The same snap returns the same sketch, including when the snap is sent again after a network error.

## Browser behavior

- A play with a sketch: the field's canvas layer plays it (length by speed, see research.md §6), then
  rests on its end frame until the next snap; the DOM ball and the old replay are hidden for it.
- A play without a sketch: today's `HighlightReplay`.
- Replay: plays the last sketch from `t = 0`, at normal speed or slow motion; the next snap waits.
- Hover or tap on a player: the label with number, name, position, rating and team.
- Reduced motion: the end frame only, for plays and replays.

## Events

| Event                | Where   | Properties                                                    |
| -------------------- | ------- | ------------------------------------------------------------- |
| `live_play_replayed` | browser | `speed`: `normal`, `slow`; `play_type`                        |
| `feature_used`       | browser | `feature`: `live.replay`, `live.player_hover` (once per game) |
