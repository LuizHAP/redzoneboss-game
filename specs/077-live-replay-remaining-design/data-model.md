# Data Model: Every Snap on the Field, and Who Has the Ball

No database change: nothing new is stored. The changes are in the live responses (see
`contracts/live-play-paths.md`) and in the website's replay types.

## Engine

### `PlayOutcome` (`packages/shared/src/types/simulation.ts`)

- `missSide?: 'left' | 'right'`: already set on a missed field goal (RED-74); now also on a missed
  extra point, from the same roll that decided it (research D4).

## Live responses (backend → website)

### `FollowUpPlayView.path` (`backgroundGameSimulation/types.ts`)

| Follow-up             | Path, in the kicking or scoring team's yard lines |
| --------------------- | ------------------------------------------------- |
| Extra point           | one `kick` segment 78 → 110, `side` on a miss     |
| Two-point try, good   | one `ground` segment 98 → 100                     |
| Two-point try, failed | `null` (the ball's stop is not decided)           |
| Kickoff               | unchanged (RED-74)                                |

### `LiveKickoff.path` (the opening kickoff)

- The same `PlayPath` as any kickoff follow-up: `kick` from the 35, then the return on the ground in
  the receiving team's color, or the kick alone on a touchback.

## Website (`packages/website/game/lib/gamePlay/`)

### `FieldHighlight` (`types.ts`): one replay on the field

- `kind`: gains `'routine'`, a play with no highlight.
- `routine?: RoutineReplay`: set on routine replays only.

### `RoutineReplay` (new, `types.ts`)

| Field                      | Meaning                                                                        |
| -------------------------- | ------------------------------------------------------------------------------ |
| `badge: WordPart[]`        | the badge's text, a team's abbreviation where the design puts it (research D3) |
| `team: TeamSide \| null`   | the badge's color: a team's, or neutral                                        |
| `posts?: 'good' \| 'wide'` | an extra point: drawn as a field goal with the shorter flight (research D4)    |

Validation: a kneel or a spike makes no `FieldHighlight`; every other snap and every follow-up makes
exactly one, a highlight or a routine replay, in the order they happened.

### Replay length

- `replayMsOf(highlight)`: 1200 for a routine replay, 2800 for the rest.
- `replayPause(speed, highlights)`: the sum of their lengths, 0 at "instant".

### `ReplayScene` (`replayTypes.ts`)

- `SceneSegment.kind` gains `'bounce'`: an incomplete pass's hops past the target (research D8),
  drawn dotted.
- `SceneBadge.parts?: WordPart[]`: a routine badge's text; the stage reads it with `wordLineText`.
  Without it, `label` and `withAbbreviation` work as before.
- Who has the ball is read from the scene's marks at each moment (`holderAt` in `possession.ts`,
  research D9), so the squeeze and the still frame carry it with no field of its own.

### State over a replay

```text
snap ──► replay (routine 1.2 s | highlight 2.8 s) ──► next replay of the same play … ──► rest
            ring: holder at each moment                                                 resting ball at
            (offense → other team at swap / return catch / kick at rest)                the next line, the
                                                                                        next offense's ring
                                                                                        and arrow
```
