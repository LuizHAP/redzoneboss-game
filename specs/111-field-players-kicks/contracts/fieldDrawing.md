# Contract: what the field does with a kick sketch

Browser side, `packages/website/game`. RED-21's layer (`fieldPlayers`) draws; this lists what a kick
adds.

## Highlight fields (`FieldHighlight`)

| Field      | Set by                                                                                                                      | Used by                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `sketch`   | a snap (punt, field goal) from `play.sketch`; a follow-up from `followUp.sketch`; the opening kickoff from `kickoff.sketch` | `fieldVisualization.tsx` draws `FieldPlayers` instead of the ball-only scene |
| `playType` | `fieldHighlightsOf` for the snap and every follow-up                                                                        | `useSketchReplay` (`play_type`), `replayMsOf` (kick at detailed)             |
| `followUp` | `followUpReplayOf`, `routineReplayOfFollowUp`                                                                               | `useSketchReplay`: a highlight with it is never kept for Replay              |

A kick highlight without a sketch is drawn as today (`HighlightReplay`, `fieldGoalScene`,
`replayScene`).

## Timing per speed

| Speed            | Automatic kick                                                                | Wait                                                         |
| ---------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `instant`        | none (also during Sim to End)                                                 | none                                                         |
| `fast`, `normal` | from the snap, in the highlight's own length (today's 1.2 to 2.8 s)           | unchanged, within 10% of today's (SC-004)                    |
| `detailed`       | from the line-up, 4.2 s per kick sketch (`replayMsOf(highlight, 'detailed')`) | the snap's, the try's and the kickoff's line-ups run in turn |

Reduced motion: the end frame only, as RED-21.

## Replay

- Kept: the last highlight with a sketch that is not a `followUp`. After a touchdown that is the
  touchdown snap; after a punt or a field goal, that kick.
- Not kept: the extra point, the kickoff, the opening kickoff. The Replay control is unavailable
  until a snap with a sketch has been shown.
- Plays from the line-up at normal speed or slow motion (`replayRunOf`, 2.2x), holds the next snap
  (`onHold`), leaves the score and play-by-play untouched.

## Labels and hover

- Labelled from the sketch's `named`: kicker, punter, returner (while he has the ball). Not labelled:
  `rusher`, any tackler on a return.
- Hover or tap on any of the 22 shows number, name, position, rating and team (RED-21's `playerTip`),
  and counts as `feature_used` `live.player_hover`.

## Events

| Event                | Where   | Properties                                                                                        |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `live_play_replayed` | browser | `speed`: `normal` or `slow`; `play_type`: the snap's real type (`punt`, `field_goal`, `run`, ...) |
| `feature_used`       | browser | `live.replay`, `live.player_hover` (as today)                                                     |

No new event. Dashboard: `live_replays_by_play_type` ("Replays do lance por tipo de jogada") in the
engagement dashboard, `live_play_replayed` broken down by `play_type`.
