# Research: The Play-by-Play Shows Where Each Play Started, on the Right Side

## D1. The spot of the snap comes from the play, labeled like the field

- **Decision**: `executeBackendPlay.ts` sets each event's `fieldPosition` from
  `fieldPositionLabel(play.yardLine)` (`game/lib/fieldPositionLabel.ts`), the line the play started
  from, offense-relative, instead of `nextDown.fieldPosition`.
- **Rationale**: the server's answer already carries the line of the snap; it is the value the
  plays table stores (3135: 31, 3140: 17, 3281: 70). `fieldPositionLabel` is what the field and the
  4th down prompt show, so the same spot reads the same everywhere (owner's answer).
- **Alternatives considered**: a new `fieldPosition` on the server's play (a server change for a
  label the client already knows how to build).

## D2. The row prints the label as it is

- **Decision**: drop `FieldPositionDisplay`, which turned "Own" into the home team's name; the row
  prints the label after the offense's badge. `PlayEvent` then no longer needs the team names.
- **Rationale**: "Own"/"Opp" are relative to the badge right before them; any team name there must
  depend on who has the ball, and the owner chose Own/Opp.

## D3. Team ids in descriptions

- **Decision**: `replaceTeamIdentifiers` loses its two fixed lines (`team-min` → away team or
  "Vikings", `team-gb` → home team or "Packers") and resolves every id through the team map, whose
  New England key becomes `nep`, the real id (`team-nep`, RED-60).
- **Rationale**: the fixed lines gave a team id another team's name in any game but MIN x GB.

## D4. Tests that fail without each fix

- `executeBackendPlay.test.ts`: a punt from the offense's own 31 whose next down is the other team's
  own 17, a holding from the offense's own 17 whose next down is its own 9, and a missed field goal
  from the opponent's 30 whose next down is the other team's own 37: the events say "Own 31",
  "Own 17" and "Opp 30". Today they say the next down's spot.
- `playByPlayCommentary.test.tsx`: the away team's play at "Own 17" in a game whose home team is
  the Packers reads "at Own 17" and never "Packers 17"; descriptions with `team-gb`, `team-min`
  and `team-nep` in a Browns x Packers game show Packers, Vikings and Patriots.
