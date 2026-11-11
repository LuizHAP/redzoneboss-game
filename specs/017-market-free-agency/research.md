# Research: Market

## Where free agents come from

- **Decision**: in the offseason, the AI teams' players whose contract ends and who are not starters
  become free agents (`planExpiringReleases`), and the AI teams then sign from that pool (`runAiMarket`).
  The coach's own team keeps the automatic renewal until RED-105.
- **Rationale**: today every contract is renewed in place and retirees get a rookie, so the pool would
  stay empty. Releasing only AI bench players fills it with real choices without taking depth from the
  coach.
- **Alternatives**: generating an undrafted class (belongs to the draft, RED-98); releasing the coach's
  expiring players too (changes the owner's roster without consent, RED-105).

## Asking contract and interest

- **Decision**: ask salary = veteran minimum + a share of the rating's value, scaled by position group
  and age, never below the minimum; ask years 1 to 4 by age. It falls by a fixed share per unsigned
  week down to the minimum. Interest = salary ratio against the ask (the main weight), years against
  the ask, team record, and a starter slot at the position; the player accepts at or above a
  threshold. All values are named and tuned by playing.
- **Rationale**: pure and monotone, so "higher salary never lowers interest" is a property test.
- **Alternatives**: random acceptance (not testable, not deterministic).

## One transaction per action

- **Decision**: `makeOffer` and `releasePlayer` lock the career row (`for update`), read the team's
  rows and write in one transaction; an offer re-reads the player and refuses if he is no longer free.
- **Rationale**: two tabs cannot pass the cap or sign the same player twice.

## Window state

- **Decision**: `open` for completed, upcoming and preseason seasons, `in_season` for the regular
  season (same rules), `closed` for the playoffs. Offers are refused only when closed.
- **Rationale**: the issue's calendar (March free agency) has no counterpart in the season model yet;
  the trade deadline is RED-104's.

## Release rule

- **Decision**: a release is refused when it would leave fewer than the minimum active players or
  remove the last QB, K or P. No dead money.
- **Rationale**: keeps a lineup possible without a per-position table.

## The AI

- **Decision**: after each weekly close and after the offseason, each AI team with cap space and
  roster room signs at most a few players, the best affordable one for its weakest position, in team-id
  order with a seeded generator (career id and week).
- **Rationale**: deterministic (SC-002), bounded, and one read of all rosters for 31 teams (SC-005).

## Payroll definition

- **Decision**: payroll is the sum of salaries of the team's players, as `summarizeRoster` does, and the
  Cap tab, the HQ block and the offer check all call the one `capSummary`.
- **Rationale**: SC-004.
