# Research: Coach job security

## Where trust is updated

- **Decision**: in `advanceSeasonWeek`'s transaction, right after `generateWeekNews` and before
  `removeOtherGamesPlays` and `advanceSeasonStage`.
- **Why**: the games of the week are final there (`finalizeGame` ran), the standings are the week's,
  and a second advance of the same week is already refused, so the update is once per game. The
  unique key (`career_id`, `game_id`) makes a repeat a no-op.
- **Alternatives**: updating when the game finishes (live game, background worker, instant
  simulation: three paths, each would need the hook); a read-time computation (a dismissal must be a
  recorded fact, not derived on every read).

## How a dismissal blocks the career

- **Decision**: `readActiveCareer` returns `dismissed: true` when an unresolved dismissal exists
  (an `exists` subquery in the query that already runs). `requireTeamPlayer` redirects to
  `/play/fired` (except on that page) and `playerAction` refuses with `career_dismissed`, like
  `fastForwarding` and `career_busy` do today.
- **Why**: a flag on the already-loaded career costs no query and reuses the gates every screen goes
  through.
- **Alternatives**: a `careers.status` value `dismissed` (changes an enum the previous release
  checks: breaks constitution V).

## Strength rank and the goal

- **Decision**: `lineupStrength` of each team's career roster (the function the Central already
  uses), ranked 1 to 32 with the team id as the tie-break; the goal and the expected win rate are a
  function of the rank (spec FR-004). Stored once per career season in `career_season_goals` the first
  time the week closes (or the Central reads it), so it does not move while rosters change.
- **Why**: fixed for the season, as "set before the season" asks; the offseason changes rosters and
  the next season reads the new ranks.
- **Expected win rate**: linear from .72 at rank 1 to .28 at rank 32; the expected wins to date are
  the rate times the games played.

## The three trust updates

- Win probability of a game: `0.5 + (opponent rank - own rank) * 0.012`, plus 0.05 at home, kept
  between 0.1 and 0.9; the surprise is the result (1, .5, 0) minus that probability.
- **Owner**: surprise times 10, plus the gap between wins and expected wins to date (capped at 3 in
  either direction) times 0.8.
- **Fans**: surprise times 8, plus 1 for a home win and minus 1 for a home loss, plus 1 for 30
  points or more.
- **Locker room**: the margin over 14 points (capped at 1.5) times 5, plus 1 or minus 1 at a
  streak of 3.
- A win never lowers a value and a loss never raises one; a tie moves nothing by more than 1.
  Everything rounds to whole numbers and the values stay between 0 and 100.

## Dismissal

- **Streak**: job score under 20 in three consecutive games, from week 7 on.
- **Black Monday**: when the week that closes the regular season is recorded, a job score under 30,
  or an owner under 20 with the goal "Make the playoffs" or higher.
- The numbers are first guesses; `jobSecurity.simulation.test.ts` runs the rules over a simulated
  full season of the 32 teams and pins SC-001 to SC-003 as bands, so a tuning that leaves them fails
  a test, not production.

## Offers

- Three to five distinct teams, never the old one. The count follows the season's record:
  .500 or better gets five, .350 to .499 four, worse three.
- Chosen over the other 31 sorted by strength rank, taking evenly spaced picks with a jitter seeded
  by the dismissal id, so the list spans strong and weak teams and a repeat gives the same list.
- Each offer shows the team's rank, its record **this season** (the first career season has no
  last season, so the artboard's "Last season" label becomes "This season") and the goal its owner
  would set.

## Accepting

- `acceptJobOffer` runs in one transaction: it marks the offer and the dismissal resolved, sets
  `careers.team_id`, seeds the three values at 50 for the new team, and writes the new season goal.
  The career's rosters are per career for all 32 teams, so nothing else moves. The old team keeps
  playing as any team the player does not coach.

## Left out of this version

- News item for a dismissal and other teams' coaches (spec assumption).
- Trust changes from press conferences (RED-15): `gameTrust` is the only writer for now.
- Anything between the dismissal and the offers: no waiting, no unemployment.
- Existing careers: no backfill for games played before this release; the first recorded week after
  it starts them at 60.
