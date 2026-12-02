# Contract: the kick sketch on the live response

The server action's answer (`executeLivePlay`, `executeLiveOpeningKickoff`) keeps its shape. A client
that ignores the new `sketch` values behaves as today.

## Where it rides

| Kick                                         | Field                            | Set when                                                                                        |
| -------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Punt, field goal (snaps)                     | `play.sketch` (`LivePlayView`)   | the worker has both rosters and the engine's result; a penalty that wiped the play out has none |
| Extra point after a touchdown                | `followUps[i].sketch`            | live request, rosters wired                                                                     |
| Kickoff after a score, a safety, or a half   | `followUps[i].sketch`            | live request, rosters wired                                                                     |
| Opening kickoff after the coin toss          | `kickoff.sketch` (`LiveKickoff`) | the live opening-kickoff call, rosters wired                                                    |
| Two-point try, kneel, spike                  | `null`                           | always                                                                                          |
| Game watched from the bracket, reopened game | `null`                           | always (`watchedPlayViews`)                                                                     |
| Background week game                         | not built                        | `followUps` not set and not the live opening kickoff                                            |

`followUps[i].sketch` is now required in the league type (`FollowUpPlayView`); the website's
`LiveFollowUpPlay.sketch` stays optional so an answer stored before this change still parses.

## Guarantees the browser relies on

1. `sketch.players` has 22 entries with distinct ids, 11 per side, each with a key at `t = 0` and one
   at the snap; the kicking team is `offense`, in its own yard lines.
2. **Punt**: the ball's flight is `air`; it lands at `LOS + kickYards` clamped to 110 (a rolled punt at
   most 100, then rests in the end zone). A returned punt ends at `100 - nextYardLine`, a return
   touchdown at 0, a zero-yard return where it was caught. A fair catch has the returner catch at
   `100 - nextYardLine` and stand. A touchback has no one running the ball back. The punter drawn is
   the `playerId` the response credits.
3. **Kickoff**: the kicker is the kicking team's depth-chart `k`; the ball lands at `35 + kickDistance`
   clamped to 110; a returned kick ends at `100 - startingYardLine` (0 for a touchdown, never in
   overtime); a touchback rolls into the end zone and stops there; the receiving team's first snap is
   on the server's `startingYardLine`.
4. **Field goal and extra point**: the kicker is the outcome's `primaryPlayerId`; the ball ends on the
   end line (110) between the uprights (`y` within 3 yards of 26.65), or outside the upright on
   `missSide` (`y` near 36% or 64% of the width, the lane the ball-only scene uses); a block ends at the
   line of scrimmage with a rusher at the ball and no return. An extra point is snapped from 85 and held
   at 78.
5. `named` carries the kicker or punter from the start, the returner from the catch, and on a block a
   `rusher`; no other player is named, and the field does not label a `rusher`.
6. Keys are sorted by `t`, inside -10 to 110 and 0 to 53.3. Every `t` is in 0 to 1.
7. The same snap (or follow-up) returns the same sketch, including when the snap is sent again after a
   network error (the stored answer is returned as it was).

## Seeds

| Kick                          | Seed                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| Punt, field goal              | `(seedOf(gameId, playCount) ^ SKETCH_SALT) >>> 0`                                        |
| Try, kickoff, opening kickoff | `(seedOf(gameId, playCount) ^ KICK_SALT ^ Math.imul(followUpsPushed, 0x9e3779b1)) >>> 0` |

`followUpsPushed` is `worker.followUps?.length ?? 0` when the follow-up is laid out, so the try and
each kickoff of one request differ. No kick reads `worker.rng`; a seeded game's plays, yards, scores,
statistics and snapshots are identical with or without the sketches.

## What does not change

`path`, `highlight`, `description`, `result`, `points` and every score and statistic of a kick; the
kick's `PlayPath` is still sent and still drives the badge and the ball-only scene when a sketch is
missing.
