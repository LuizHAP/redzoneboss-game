# Research: Every Snap on the Field, and Who Has the Ball

Facts are from main at dddfbcc (RED-74 merged) on 2026-10-15. The Claude Design export is
`~/Downloads/Endzone Simulator Career Mode (1).zip`; its `Live Game`, `Field Replay` and
`Live Field Replay` pages hold the routine plays this issue draws (RED-74 research D7 has the rest).

## D1. What reaches the field today (found)

- `fieldHighlightsOf` (`website/game/lib/gamePlay/fieldHighlights.ts:44-92`) pushes the play only when
  it has a `highlight`, and each follow-up only when it has one. Every other snap moves the resting
  ball and draws nothing.
- Pace: `replayPause` gives each highlight `HIGHLIGHT_REPLAY_MS` (2800); `useGameEngine.ts:423-425`
  adds it to `getPlayDelay` (500 ms at "fast" and "normal", 4000 at "detailed", 0 at "instant").
  `useHighlightSequence` and `ReplayStage` (`useReplayClock`, the 60% rest) run on the same 2800.
- The opening kickoff (`openingKickoff.ts:135`) puts a field highlight only when it was a return
  touchdown, and with no path.
- Paths the server sends (`backgroundGameSimulation/playPath.ts`): every snap whose ball moved, punts,
  field goals and every kickoff follow-up. Extra points and two-point tries go out with `path: null`
  (`backgroundGameSimulationFacade.ts:1228`, `:1286`); the opening kickoff's `LiveKickoff` has no path.
- The resting ball (`fieldVisualization/components/restingBall`) is the same brown ball for both
  teams; the parked replay ball replaces it while a replay with a path is on screen, at rest too.

## D2. Which plays replay, and how long

- **Decision**: every snap and every follow-up becomes a field replay, except a kneel and a spike
  (nothing moves and the design writes no badge for them). A play with a highlight keeps its 2.8 s
  replay; any other is a **routine replay** of 1.2 s (`ROUTINE_REPLAY_MS`). Each replay knows its own
  length (`replayMsOf`): the pause before the next snap is their sum, and the sequence, the clock and
  the 60% rest use it.
- A routine scene is the play's normal scene, squeezed so the ball stops by 900 ms
  (`ROUTINE_STOP_MS`); the badge holds the rest. A 4-yard run (stop ≈ 450 ms) plays at full speed; a
  short pass (≈ 1210 ms) at 74%; a kickoff with a long return (≈ 1980 ms) at 45%. The squeeze is the
  one `sceneWords.ts` already uses for long plays, moved to its own module so both use it.
- **Rationale**: the owner's "cerca de 1,2 s". The design's own fast mode cuts only the hold after
  the badge (the motion stays at full speed, +450 ms), so a routine play there runs 1.1–2.4 s; over
  ~130 routine replays a game that is ~3.6 extra minutes, past SC-002. At 1.2 s it is ~2.6 minutes.
- **Alternatives considered**: the design's fast mode (rejected, SC-002); one speed-up factor for all
  plays (rejected: short runs would blur and kicks would still run long).

## D3. The routine badges

- **Decision**: built on the website from the play the server sent (`routineBadge.ts`), as text parts
  with the teams' abbreviations where the design puts them (the `WordPart[]` the big words' lines
  already use, read by `wordLineText`). The badge's color follows the design's `tm`:

  | Play                          | Badge                                  | Color          |
  | ----------------------------- | -------------------------------------- | -------------- |
  | Run or catch, no first down   | `ATL +9 YARDS` (`+1 YARD`, `−2 YARDS`) | offense        |
  | Run or catch for a first down | `ATL +4 · FIRST DOWN`                  | offense        |
  | Run or catch for no gain      | `ATL NO GAIN`                          | offense        |
  | Incomplete pass               | `INCOMPLETE`                           | neutral        |
  | Sack (1st or 2nd down)        | `SACK · ATL −7`                        | defense        |
  | Punt run back                 | `PIT RET 7`                            | returning team |
  | Punt not run back             | `PIT BALL · OWN 12`                    | returning team |
  | Kickoff run back              | `ATL RET 30 · OWN 27`                  | returning team |
  | Kick to the end zone          | `TOUCHBACK`                            | neutral        |
  | Extra point good              | `XP GOOD`                              | kicking team   |
  | Extra point missed            | `XP NO GOOD · WIDE LEFT`               | neutral        |
  | Two-point try failed          | `2-PT NO GOOD`                         | neutral        |

- The design writes the rows above the line `Punt not run back`, plus `TOUCHBACK` and `XP GOOD`. The
  others follow its style for cases the design doesn't show: the gain's sign and singular, the run
  stopped at the line (the spec's edge case), the punt the engine fairly caught or downed (it doesn't
  tell them apart, so the badge says whose ball and where), the missed extra point (as the missed
  field goal's `NO GOOD · WIDE LEFT`), the failed two-point try.
- Return yards and the spot come from the path the server sent: the return is the ground segment
  after the kick, the spot `100 −` where it ended (in the kicking team's yard lines).
- **Alternatives considered**: badges built by the server (rejected: the badge is display text, and
  the server already sends every number it needs).

## D4. The extra point's path and miss side (engine)

- **Decision**: `resolvePAT` draws `rng.next()` once instead of `rollSuccess(p)` (which is
  `next() < p`): good under the chance, and a miss goes left in the lower half of the rest, right in
  the upper, as `resolveFieldGoal` has done since RED-74 (`PlayOutcome.missSide`). The facade's
  fallback without rosters (`rollSuccess(EXTRA_POINT_SUCCESS_RATE)`) does the same. Same draws in the
  same order, so every seeded game plays out as before (checked as RED-74 T009 did).
- Path: the NFL snaps an extra point from the 15 since 2015, the 95.9% the engine uses is that rate,
  and the design draws it from there (`los:85`, holder at 78, posts at 110). The server sends one
  `kick` segment from the holder 7 yards behind the 15 (yard 78) to the end line (110), with the
  miss's side, the same shape as a field goal's.
- The website draws it with the field goal's scene and a shorter, lower flight from the design
  (kick 400–1100 ms, arc 0.45), no big word, the `XP GOOD` badge (spec board 1y: "Mesma animação do
  field goal, mais curta. Sem palavra grande, só o selo XP GOOD.").
- The field's line of scrimmage for the try is the 15 (the kick's start plus the 7 yards back).

## D5. The two-point try's path (engine)

- **Found**: `resolve2PC` (`specialTeams/twoPointConversion.ts`) decides a two-point try with one
  roll at 48%, with no play type, no yards and no side; the facade's fallback does the same.
- **Decision**: a good try sends one `ground` segment from the 2 (98) to the goal line (100), the ball
  carried in as a touchdown run is drawn; a failed try sends no path, like any snap whose ball didn't
  move, and its badge `2-PT NO GOOD` shows at the 2 for the short replay. The good try keeps its
  highlight (`2-PT CONVERSION`, the big word's line from RED-74).
- **Rationale**: Principle IV: the screen draws what the server decided, and the engine decides only
  that the ball got in or not. Choosing run or pass, or where a failed try was stopped, is engine work
  that belongs with the pass side in RED-79.
- **Alternatives considered**: a pass or a run picked for the drawing (rejected: it would show a play
  the engine never ran).

## D6. The opening kickoff

- **Decision**: `LiveKickoff` carries the same `path` as the other kickoffs (`kickoffPathOf`), and
  `openingKickoff.ts` puts its replay on the field, routine or a return touchdown, so the first snap
  waits for it like any other kick. The kickoff modal stays as it is.
- **Found at T003**: `resolveKickoff`'s `returnYards` is the line the receiving team starts on
  (`startingYardLine = clamp(returnYards, 16, 55)`), and its play-by-play reads "return it 30 yards to
  their 30". RED-74's path ran the return back that many yards from where the kick came down, so it
  ended up to ~15 yards from the next snap (a 68-yard kick returned "30" stopped at the 27, the snap
  was at the 30). **Decision**: the return runs from where the kick came down to the starting line
  (a return touchdown into the end zone, as before); the badge's `RET N` is the return drawn and its
  `OWN N` the line the next snap is on. The engine's return yards stay RED-79's.

## D7. Where a routine play with no path rests its badge

- A run stopped at the line (and a failed two-point try) has no path. Its scene gets a still segment
  at the line of scrimmage (from and to the snap's line, 250 ms on the ground), so the ball, its ring
  and the badge sit on the line for the short replay. The website builds it from the snap's line the
  server sent; it draws no motion the server didn't decide.

## D8. The incomplete pass's bounce (design)

- The design's incomplete pass (`Field Replay` 1b) arcs to the target, then "a bola quica duas vezes
  num traço pontilhado e fica a 65%": a `bounce` segment 4 yards on along the throw, 470 ms, two hops
  (the first 10 px high to 55% of the way, the second 45% of that), a dotted trail (dash `0.1 7`). The
  X stays at the target. RED-74 left it out because an incomplete pass was never a highlight; every
  pass now replays, so it is in scope (`design-pass-scope`: what the design shows inside the spec
  gets built). Drawing only: the server's path still ends at the target.

## D9. The possession ring and arrow

- The ring and the arrow are not in the design; they follow its style (team color with a white edge,
  as the trails, badges and marks). Proposed sizes, to tune at the visual check:
  - **Ring**: a circle of radius 11 px around the ball (8 on a phone), 2.5 px in the team's field
    color (`fieldColor`, the team's second color when the first blends into the grass, as RED-74's
    trails) over a 5.5 px white edge.
  - **Arrow**: a filled triangle 8 px long, in the same color with a 1.5 px white edge, 18 px ahead of
    the ball on the side the offense attacks in the quarter (`attacksRight`), pointing at that end zone.
- **At rest**: when the last replay ends, its parked ball gives way to the resting ball, which stands
  at the next snap's line with the next offense's ring and arrow; the trail, marks and badge stay at
  60% as RED-74 left them. For most plays the two spots are the same; after a touchback or a missed
  field goal the ball shows where the next snap really is.
- **During a replay**: the replay ball wears the ring of whoever has the ball at that moment, read from
  the scene (`possessionOf`): the first segment's team, then the team of each change-of-possession
  ring (`swap`: an interception, a lost fumble), of each catch by the other team (a kick run back),
  and the receiving team where a kick came to rest (`rest`: a touchback, a punt not run back). A sack's
  star, a catch by the offense and the posts change nothing. No arrow while the ball moves.
- **Alternatives considered**: ring on the parked replay ball at rest (rejected: after a touchback it
  would sit in the end zone while the next snap is at the 35).

## D10. Reduced motion, instant speed, the last snap

- Reduced motion: `stillSceneOf` already shows any scene's last frame at once; the routine clock
  jumps at 1.2 s instead of 2.8 s. The ring takes the holder at the end; the resting ball's ring and
  arrow don't move.
- "Instant": `replayPause` stays 0; nothing changes.
- The last snap of the game replays like any other, then the field rests.

## D12. Where a play starts (the owner's call 1, 2026-10-16)

- **Decision**: the server's path starts each play where the design draws it, as it already does
  for the field goal's holder: a pass (and a screen, a play-action pass) from the quarterback's drop
  6 yards behind the line; a run or a draw from the handoff 5 behind; a quarterback sneak at the
  line; a sack from the drop, at most 4 behind and never past half the loss, so the trail always
  runs backward to the spot; a punt from the punter 13 behind. The catch point, the spot where the
  ball was downed, the return and the kick's landing don't move.
- From the design: `Field Replay` draws a pass from 29 with the line at 35, a run from 25 with the
  line at 30, a sack from 36 with the line at 40, a punt from 25 with the line at 38; `Live Game`
  repeats 5–6 for passes and runs.
- The play's yards still count from the line: the big word's "24-YD PASS" reads the snap's line,
  not the path's first point, and the badges read the play's yards.
- Calls 2–4 of the checkpoint keep what is built: straight returns, the two-point drawing (D5), the
  kickoff badge's drawn return (D6).

## D11. How long a game gets (SC-002)

- A game has ~125–135 snaps, ~10 kickoffs and ~4–5 tries; ~15–25 of them are highlights today. With
  ~130 routine replays at 1.2 s the "fast" game grows by ~2.6 minutes; the quickstart measures one
  whole game.
