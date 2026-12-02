# Data Model: Players on the live field for kicks

No table changes and no migration. A kick's sketch is part of the live response, and through it of
`live_games.answer`, which already keeps the last answer as JSON.

## `PlaySketch` for a kick (`packages/shared/src/types/playSketch.ts`)

The type is RED-21's; only three unions grow. No field is added.

| Type              | Added values                                        | Meaning                                                                                              |
| ----------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `SketchFormation` | `kickoff`, `punt`, `field_goal`                     | the kicking unit's line-up; an extra point is `field_goal`                                           |
| `SketchAlignment` | `kickoff_return`, `punt_return`, `field_goal_block` | the receiving unit's line-up; an extra point is `field_goal_block`                                   |
| `SketchRole`      | `kicker`, `punter`, `returner`, `rusher`            | `kicker` on a kickoff, field goal or extra point; `rusher` is listed but never labelled (research 8) |

What the existing fields hold for a kick:

| Field                     | For a kick                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `players`                 | 22: the 11 kicking players on `side: 'offense'`, the 11 facing them on `'defense'`; `route` is always `false`     |
| `ball`                    | keys from where the ball is set (the tee, the snapper, the holder) through the flight to where it ends            |
| `air`                     | `[t0, t1]`: the ball leaves the foot at `t0` and lands (or passes the posts) at `t1`; never `null` for a kick     |
| `hotId`                   | the returner while he has the ball, the kicker on a place kick, else `null`                                       |
| `named`                   | kicker or punter from `0`; returner from the catch; rusher (block only)                                           |
| `endT`                    | the moment the kick is over: the tackle, the catch of a fair catch, the rest of the ball, the ball past the posts |
| `formation` / `alignment` | as above                                                                                                          |

Coordinates are RED-21's: `x` the kicking team's yard line, -10 to 110; `y` yards from its left
sideline, 0 to 53.3; `t` 0 to 1, the play starting at `SNAP_T` (0.12). Every player's first two keys
are `[0, x, y]` and `[SNAP_T, x, y]` (`fromLineup`), which `sketchFrame` reads as the snap.

## Kick timelines (`kickConstants.ts`)

| Kick        | Starts                                              | Foot   | `air`         | Lands or passes | Ends                                                    |
| ----------- | --------------------------------------------------- | ------ | ------------- | --------------- | ------------------------------------------------------- |
| Kickoff     | run-up `0.12`                                       | `0.24` | `[0.24,0.56]` | `0.56`          | return `0.95`; touchback rest `0.80`                    |
| Punt        | snap `0.12`                                         | `0.28` | `[0.28,0.62]` | `0.62`          | return `0.95`; fair catch `0.70`; touchback rest `0.85` |
| Field goal  | snap `0.12`                                         | `0.30` | `[0.30,0.80]` | `0.80`          | `0.90`; blocked: ball down at `0.45`                    |
| Extra point | as field goal, from the 15 (hold at 78, snap at 85) |

The numbers are starting values; the tests assert the order (`foot < landing < end`), not the values.

## Server-side shapes (`packages/league/src/domains/playSketch/types.ts`)

```ts
export type KickInput =
  | {
      kind: 'kickoff';
      kickDistance: number;
      isTouchback: boolean;
      isReturnTouchdown: boolean;
      startingYardLine: number;
    }
  | {
      kind: 'punt';
      los: number;
      kickYards: number;
      returnYards: number;
      isTouchback: boolean;
      isFairCatch: boolean;
      isReturnTouchdown: boolean;
      receivingYardLine: number;
      punterId?: string;
    }
  | {
      kind: 'field_goal' | 'extra_point';
      los: number; // the line of scrimmage; 85 for an extra point
      result: 'good' | 'miss' | 'blocked';
      missSide?: 'left' | 'right';
      kickerId?: string;
    };

export interface KickRosters {
  kicking: SimulationTeamRoster;
  receiving: SimulationTeamRoster;
}
```

`sketchKick(input: KickInput, rosters: KickRosters, random: SketchRandom): PlaySketch | null`.

## League shapes (`packages/league/src/services/backgroundGameSimulation/types.ts`)

| Type               | Change                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `PlayResult`       | `punt?: { isTouchback: boolean; isFairCatch: boolean; isReturnTouchdown: boolean }`, set by `executeNFLPunt` only; not persisted |
| `FollowUpPlayView` | `sketch: PlaySketch \| null`, required so every producer says it (the facade's three, `watchedPlayViews`)                        |
| `LiveKickoff`      | `sketch: PlaySketch \| null`                                                                                                     |
| `LivePlayView`     | unchanged: `sketch` already exists and now also holds a punt's or a field goal's                                                 |

## Website shapes (`packages/website/game/lib/gamePlay/types.ts`, `openingKickoff.ts`)

| Type                       | Change                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `LiveFollowUpPlay`         | `sketch?: PlaySketch \| null`                                                                                                      |
| `ServedKickoff['kickoff']` | `sketch?: PlaySketch \| null`                                                                                                      |
| `FieldHighlight`           | `playType?: string` (a snap's and a follow-up's real type); `followUp?: true` (set on follow-up highlights, never kept for Replay) |
| `SketchRun`                | unchanged                                                                                                                          |

## Rules

- The 22 ids are distinct; 11 are the kicking roster's, 11 the receiving roster's. The kicker
  (kickoff: the depth chart's `k`; field goal, extra point: the outcome's `primaryPlayerId`), punter
  (the credited `playerId`), long snapper (`ls`) and returner (`kr` on a kickoff, `pr` on a punt) are
  in the line-up; the holder is the punter.
- The ball's last key agrees with the paths the server already draws: a punt's landing with
  `playPathOf`'s `kick.to` (clamped to 110, a rolled punt landing at most 100 and resting at least
  100), a return's end with `100 - nextYardLine` (0 for a touchdown), a kickoff's end with
  `kickoffPathOf`'s last segment, a field goal's with the end line (110), inside the uprights or outside
  the named side, a block with the line of scrimmage.
- A fair catch has no run after the catch; a touchback has no returner running; a field goal and an
  extra point have no return.
- Keys are sorted by `t` and stay inside the field.
- The same game, `playCount`, follow-up index and input always give the same sketch.
- No roll reads `worker.rng`.
